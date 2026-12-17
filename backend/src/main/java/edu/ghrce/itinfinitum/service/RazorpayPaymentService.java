package edu.ghrce.itinfinitum.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ghrce.itinfinitum.dto.PaymentDtos.*;
import edu.ghrce.itinfinitum.entity.*;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class RazorpayPaymentService {

    private final TeamRepository teamRepository;
    private final RegistrationRepository registrationRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentWebhookRepository webhookRepository;
    private final EventSettingsRepository settingsRepository;
    private final EmailService emailService;
    private final AdminCmsService adminCmsService;
    private final ObjectMapper objectMapper;

    @Value("${app.razorpay.key-id:rzp_test_infinitum2027}")
    private String keyId;

    @Value("${app.razorpay.key-secret:infinitum_test_secret_change_me}")
    private String keySecret;

    @Value("${app.razorpay.webhook-secret:infinitum_webhook_secret_change_me}")
    private String webhookSecret;

    @Value("${app.razorpay.mock-mode:true}")
    private boolean mockMode;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public RazorpayPaymentService(
            TeamRepository teamRepository,
            RegistrationRepository registrationRepository,
            PaymentRepository paymentRepository,
            PaymentWebhookRepository webhookRepository,
            EventSettingsRepository settingsRepository,
            EmailService emailService,
            AdminCmsService adminCmsService,
            ObjectMapper objectMapper) {
        this.teamRepository = teamRepository;
        this.registrationRepository = registrationRepository;
        this.paymentRepository = paymentRepository;
        this.webhookRepository = webhookRepository;
        this.settingsRepository = settingsRepository;
        this.emailService = emailService;
        this.adminCmsService = adminCmsService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public CreateOrderResponse createOrder(Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"));
        Registration reg = registrationRepository.findByTeamId(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration record missing"));

        if ("PAID".equals(reg.getStatus()) || "CONFIRMED".equals(team.getRegistrationStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "Registration is already PAID and CONFIRMED.");
        }

        EventSettings settings = settingsRepository.findByEventId(team.getEvent().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Settings missing"));

        // Authoritative server-side fee calculation
        long amountPaise = (long) team.getTeamSize() * settings.getFeePerParticipant() * 100L;
        reg.setCalculatedAmountPaise(amountPaise);
        registrationRepository.save(reg);

        String receiptNo = "RCPT-" + team.getTeamCode() + "-" + System.currentTimeMillis() % 100000;
        boolean useMock = isEffectiveMockMode(settings);
        String orderId;

        if (useMock) {
            orderId = "order_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        } else {
            orderId = createRealRazorpayOrder(amountPaise, reg.getCurrency(), receiptNo, team.getTeamCode());
        }

        Payment payment = new Payment();
        payment.setEvent(team.getEvent());
        payment.setRegistration(reg);
        payment.setTeam(team);
        payment.setRazorpayOrderId(orderId);
        payment.setAmountPaise(amountPaise);
        payment.setCurrency(reg.getCurrency());
        payment.setStatus("CREATED");
        payment.setReceiptNumber(receiptNo);
        paymentRepository.save(payment);

        return new CreateOrderResponse(
                orderId,
                keyId,
                amountPaise,
                (int) (amountPaise / 100),
                reg.getCurrency(),
                receiptNo,
                team.getTeamCode(),
                team.getTeamName(),
                team.getLeaderName(),
                team.getLeaderEmail(),
                team.getLeaderMobile(),
                useMock
        );
    }

    @Transactional
    public PaymentRecordDto verifyPayment(VerifyPaymentRequest req) {
        Payment payment = paymentRepository.findByRazorpayOrderId(req.razorpayOrderId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Razorpay order not found."));

        if ("CAPTURED".equals(payment.getStatus())) {
            return toDto(payment);
        }

        String expectedSig = hmacSha256Hex(req.razorpayOrderId() + "|" + req.razorpayPaymentId(), keySecret);
        if (!constantTimeEquals(expectedSig, req.razorpaySignature())) {
            payment.setStatus("FAILED");
            payment.setFailureReason("Invalid Razorpay payment signature.");
            paymentRepository.save(payment);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment signature verification failed.");
        }

        markPaymentCaptured(payment, req.razorpayPaymentId(), req.razorpaySignature(), "RAZORPAY");
        return toDto(payment);
    }

    @Transactional
    public PaymentRecordDto mockCompleteOrder(MockCompleteRequest req) {
        Payment payment = paymentRepository.findByRazorpayOrderId(req.razorpayOrderId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found."));
        EventSettings settings = settingsRepository.findByEventId(payment.getEvent().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Settings missing"));

        if (!isEffectiveMockMode(settings)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Test payment simulator is disabled in live mode.");
        }

        if (req.succeed()) {
            String mockPayId = "pay_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
            String sig = hmacSha256Hex(req.razorpayOrderId() + "|" + mockPayId, keySecret);
            return verifyPayment(new VerifyPaymentRequest(req.razorpayOrderId(), mockPayId, sig));
        } else {
            return recordFailure(new PaymentFailureRequest(
                    req.razorpayOrderId(),
                    req.failureReason() != null ? req.failureReason() : "Simulated payment failure in Razorpay Test Mode"));
        }
    }

    @Transactional
    public PaymentRecordDto recordFailure(PaymentFailureRequest req) {
        Payment payment = paymentRepository.findByRazorpayOrderId(req.razorpayOrderId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found."));
        if ("CAPTURED".equals(payment.getStatus())) {
            return toDto(payment);
        }
        payment.setStatus("FAILED");
        payment.setFailureReason(req.reason() != null ? req.reason() : "Payment cancelled or failed at gateway.");
        payment = paymentRepository.save(payment);

        Registration reg = payment.getRegistration();
        if (!"PAID".equals(reg.getStatus())) {
            reg.setStatus("FAILED");
            registrationRepository.save(reg);
        }
        return toDto(payment);
    }

    @Transactional
    public Map<String, Object> handleWebhook(String rawPayload, String signature, String webhookEventId) {
        if (signature == null || signature.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Missing X-Razorpay-Signature header.");
        }

        String expected = hmacSha256Hex(rawPayload, webhookSecret);
        if (!constantTimeEquals(expected, signature)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid Razorpay webhook signature.");
        }

        String dedupId = (webhookEventId != null && !webhookEventId.isBlank())
                ? webhookEventId
                : "sha256_" + hmacSha256Hex(rawPayload, "dedup");

        if (webhookRepository.existsByWebhookEventId(dedupId)) {
            return Map.of("status", "IGNORED_REPLAY", "webhookEventId", dedupId);
        }

        Map<String, Object> payloadMap;
        try {
            payloadMap = objectMapper.readValue(rawPayload, new TypeReference<>() {});
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Malformed webhook JSON payload.");
        }

        String eventType = String.valueOf(payloadMap.getOrDefault("event", "unknown"));
        String orderId = extractNestedString(payloadMap, "payload", "payment", "entity", "order_id");
        String paymentId = extractNestedString(payloadMap, "payload", "payment", "entity", "id");
        String method = extractNestedString(payloadMap, "payload", "payment", "entity", "method");

        PaymentWebhook hook = new PaymentWebhook();
        hook.setWebhookEventId(dedupId);
        hook.setEventType(eventType);
        hook.setRazorpayOrderId(orderId);
        hook.setRazorpayPaymentId(paymentId);
        hook.setSignature(signature);
        hook.setPayloadJson(rawPayload);
        hook.setVerified(true);
        hook.setProcessedAt(LocalDateTime.now());
        webhookRepository.save(hook);

        if (orderId != null) {
            paymentRepository.findByRazorpayOrderId(orderId).ifPresent(payment -> {
                if ("payment.captured".equals(eventType) || "order.paid".equals(eventType)) {
                    if (!"CAPTURED".equals(payment.getStatus())) {
                        markPaymentCaptured(payment, paymentId != null ? paymentId : "webhook_pay", signature,
                                method != null ? method.toUpperCase() : "WEBHOOK");
                    }
                } else if ("payment.failed".equals(eventType)) {
                    if (!"CAPTURED".equals(payment.getStatus())) {
                        payment.setStatus("FAILED");
                        payment.setFailureReason("Webhook reported payment.failed");
                        paymentRepository.save(payment);
                    }
                }
            });
        }

        return Map.of("status", "PROCESSED", "eventType", eventType, "webhookEventId", dedupId);
    }

    private void markPaymentCaptured(Payment payment, String razorpayPaymentId, String signature, String method) {
        LocalDateTime now = LocalDateTime.now();
        payment.setRazorpayPaymentId(razorpayPaymentId);
        payment.setRazorpaySignature(signature);
        payment.setStatus("CAPTURED");
        payment.setPaymentMethod(method);
        payment.setVerifiedAt(now);
        payment.setFailureReason(null);
        paymentRepository.save(payment);

        Registration reg = payment.getRegistration();
        reg.setStatus("PAID");
        reg.setConfirmedAt(now);
        registrationRepository.save(reg);

        Team team = payment.getTeam();
        team.setRegistrationStatus("CONFIRMED");
        teamRepository.save(team);

        emailService.sendNotification(
                team.getLeaderEmail(),
                team.getEvent().getName() + " — Registration CONFIRMED (" + team.getTeamCode() + ")",
                "Congratulations " + team.getLeaderName() + "!\n\nYour payment of " + payment.getCurrency() + " "
                        + (payment.getAmountPaise() / 100) + " (Receipt: " + payment.getReceiptNumber() + ") has been verified.\n"
                        + "Team ID: " + team.getTeamCode() + "\n"
                        + "Log in to your Participant Dashboard to download your Confirmation Pass PDF, QR Check-In Code, and Payment Receipt."
        );

        adminCmsService.evictAndBroadcast(team.getEvent(), "Team payment confirmed: " + team.getTeamCode());
    }

    private String createRealRazorpayOrder(long amountPaise, String currency, String receipt, String teamCode) {
        try {
            String auth = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            Map<String, Object> body = Map.of(
                    "amount", amountPaise,
                    "currency", currency,
                    "receipt", receipt,
                    "notes", Map.of("teamCode", teamCode)
            );
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/orders"))
                    .header("Authorization", "Basic " + auth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Razorpay order creation failed: " + response.body());
            }
            Map<String, Object> respMap = objectMapper.readValue(response.body(), new TypeReference<>() {});
            return String.valueOf(respMap.get("id"));
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Unable to reach Razorpay API: " + e.getMessage());
        }
    }

    private boolean isEffectiveMockMode(EventSettings settings) {
        boolean placeholderKey = keyId == null || keyId.contains("replace") || keyId.equals("rzp_test_infinitum2027");
        return mockMode || placeholderKey || Boolean.TRUE.equals(settings.getRazorpayTestMode());
    }

    private String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("HMAC-SHA256 error", e);
        }
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    @SuppressWarnings("unchecked")
    private String extractNestedString(Map<String, Object> root, String... keys) {
        Object cur = root;
        for (String key : keys) {
            if (!(cur instanceof Map<?, ?> map)) return null;
            cur = map.get(key);
            if (cur == null) return null;
        }
        return String.valueOf(cur);
    }

    public PaymentRecordDto toDto(Payment p) {
        return new PaymentRecordDto(
                p.getId(), p.getRazorpayOrderId(), p.getRazorpayPaymentId(), p.getAmountPaise(),
                (int) (p.getAmountPaise() / 100), p.getCurrency(), p.getStatus(), p.getPaymentMethod(),
                p.getFailureReason(), p.getReceiptNumber(), p.getVerifiedAt(), p.getCreatedAt(),
                p.getTeam().getTeamCode(), p.getTeam().getTeamName()
        );
    }
}
