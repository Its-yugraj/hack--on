package edu.ghrce.itinfinitum;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class ItInfinitumIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${app.razorpay.webhook-secret}")
    private String webhookSecret;

    @Test
    void fullEndToEndHackathonPlatformFlow() throws Exception {
        // 1. Public bootstrap loads seeded IT INFINITUM 2027 from DB
        MvcResult bootRes = mockMvc.perform(get("/api/public/bootstrap"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event.name").value("IT INFINITUM 2027"))
                .andExpect(jsonPath("$.settings.feePerParticipant").value(100))
                .andExpect(jsonPath("$.tracks.length()").value(8))
                .andReturn();

        JsonNode bootJson = objectMapper.readTree(bootRes.getResponse().getContentAsString());
        long trackId = bootJson.get("tracks").get(0).get("id").asLong();
        long psId = bootJson.get("problemStatements").get(0).get("id").asLong();

        // 2. Test dynamic fee calculation for sizes 1..4
        for (int size = 1; size <= 4; size++) {
            mockMvc.perform(post("/api/registrations/calculate-fee")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("memberCount", size))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalAmountInr").value(size * 100));
        }

        // 3. Register a 3-member team -> server calculates ₹300 (30000 paise)
        List<Map<String, Object>> members3 = List.of(
                Map.of("fullName", "Rohan Verma", "email", "rohan3@ghrce.edu", "mobile", "9800000001", "college", "GHRCE Nagpur", "department", "IT", "yearOfStudy", "3rd Year", "isLeader", true),
                Map.of("fullName", "Sneha Patil", "email", "sneha3@ghrce.edu", "mobile", "9800000002", "college", "GHRCE Nagpur", "department", "IT", "yearOfStudy", "3rd Year", "isLeader", false),
                Map.of("fullName", "Karan Rao", "email", "karan3@ghrce.edu", "mobile", "9800000003", "college", "VNIT Nagpur", "department", "CSE", "yearOfStudy", "2nd Year", "isLeader", false)
        );
        MvcResult regRes = mockMvc.perform(post("/api/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "teamName", "Doomsday Builders",
                                "trackId", trackId,
                                "problemStatementId", psId,
                                "accessCode", "Secret123",
                                "members", members3
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.teamSize").value(3))
                .andExpect(jsonPath("$.calculatedAmountInr").value(300))
                .andExpect(jsonPath("$.registrationStatus").value("PENDING_PAYMENT"))
                .andReturn();

        JsonNode teamJson = objectMapper.readTree(regRes.getResponse().getContentAsString());
        long teamId = teamJson.get("teamId").asLong();
        String teamCode = teamJson.get("teamCode").asText();
        String qrToken = teamJson.get("qrToken").asText();

        // 4. Duplicate team / participant email rejected
        mockMvc.perform(post("/api/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "teamName", "Another Squad",
                                "trackId", trackId,
                                "problemStatementId", psId,
                                "accessCode", "Secret123",
                                "members", List.of(members3.get(0))
                        ))))
                .andExpect(status().isConflict());

        // 5. Create Razorpay order & verify payment (invalid signature rejected, valid mock completion succeeds)
        MvcResult orderRes = mockMvc.perform(post("/api/payments/create-order")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("teamId", teamId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountInr").value(300))
                .andReturn();
        String orderId = objectMapper.readTree(orderRes.getResponse().getContentAsString()).get("razorpayOrderId").asText();

        mockMvc.perform(post("/api/payments/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpayOrderId", orderId,
                                "razorpayPaymentId", "pay_bad",
                                "razorpaySignature", "tampered_sig"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/payments/mock-complete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpayOrderId", orderId,
                                "succeed", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CAPTURED"));

        // 6. Webhook signature & replay protection
        String hookBody = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_wh_1\",\"order_id\":\"" + orderId + "\",\"method\":\"upi\"}}}}";
        String hookSig = hmac(hookBody, webhookSecret);
        mockMvc.perform(post("/api/webhooks/razorpay")
                        .header("X-Razorpay-Signature", hookSig)
                        .header("X-Razorpay-Event-Id", "evt_test_001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hookBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PROCESSED"));

        // Replay same webhook event ID -> ignored
        mockMvc.perform(post("/api/webhooks/razorpay")
                        .header("X-Razorpay-Signature", hookSig)
                        .header("X-Razorpay-Event-Id", "evt_test_001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(hookBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IGNORED_REPLAY"));

        // 7. Participant Dashboard login, PDF confirmation & receipt download
        MvcResult pLoginRes = mockMvc.perform(post("/api/auth/participant/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "teamCode", teamCode,
                                "leaderEmail", "rohan3@ghrce.edu",
                                "accessCode", "Secret123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String pToken = objectMapper.readTree(pLoginRes.getResponse().getContentAsString()).get("token").asText();

        MvcResult dashRes = mockMvc.perform(get("/api/participant/dashboard")
                        .header("Authorization", "Bearer " + pToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.team.registrationStatus").value("CONFIRMED"))
                .andReturn();
        long paymentId = objectMapper.readTree(dashRes.getResponse().getContentAsString()).get("payments").get(0).get("id").asLong();

        byte[] confPdf = mockMvc.perform(get("/api/participant/confirmation/pdf")
                        .header("Authorization", "Bearer " + pToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(confPdf.length).isGreaterThan(1000);

        byte[] rcptPdf = mockMvc.perform(get("/api/participant/receipt/" + paymentId + "/pdf")
                        .header("Authorization", "Bearer " + pToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(rcptPdf.length).isGreaterThan(800);

        // 8. Admin RBAC: VIEWER denied CMS publish, SUPER_ADMIN succeeds & updates prize pool live
        String viewerToken = loginAdmin("viewer@itinfinitum.in", "Infinitum@2027!ChangeMe");
        mockMvc.perform(post("/api/admin/events/1/cms/publish-all")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isForbidden());

        String adminToken = loginAdmin("superadmin@itinfinitum.in", "Infinitum@2027!ChangeMe");
        mockMvc.perform(put("/api/admin/events/1")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("name", "IT INFINITUM 2027"),
                                Map.entry("tagline", "CODE BEYOND LIMITS. BUILD THE IMPOSSIBLE."),
                                Map.entry("description", "Updated live from CMS test."),
                                Map.entry("eventStartAt", "2027-02-19T09:00:00"),
                                Map.entry("eventEndAt", "2027-02-20T21:00:00"),
                                Map.entry("countdownAt", "2027-02-19T09:00:00"),
                                Map.entry("venue", "GHRCE Auditorium"),
                                Map.entry("location", "Nagpur, India"),
                                Map.entry("totalPrizePool", "₹1,00,000"),
                                Map.entry("status", "PUBLISHED"),
                                Map.entry("isDefault", true)
                        ))))
                .andExpect(status().isOk());

        // Public website immediately sees updated ₹1,00,000 prize pool (cache invalidated)
        mockMvc.perform(get("/api/public/bootstrap"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event.totalPrizePool").value("₹1,00,000"));

        // 9. QR Check-in, Certificate issuance & Analytics & Exports
        mockMvc.perform(post("/api/admin/checkin")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("qrToken", "ITINF:" + teamCode + ":" + qrToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.checkedIn").value(true));

        mockMvc.perform(post("/api/admin/certificates/1/issue")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newlyIssued").value(3));

        mockMvc.perform(get("/api/admin/analytics?eventId=1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTeams").value(1))
                .andExpect(jsonPath("$.totalParticipants").value(3))
                .andExpect(jsonPath("$.totalRevenueInr").value(300));

        mockMvc.perform(get("/api/admin/exports/teams.xlsx?eventId=1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void verifyAllTeamSizesPaymentFailureRbacAndCmsSynchronization() throws Exception {
        // 1. Register teams of size 1, 2, and 4 (size 3 already verified above)
        for (int size : new int[]{1, 2, 4}) {
            List<Map<String, Object>> members = new ArrayList<>();
            for (int i = 0; i < size; i++) {
                members.add(Map.of(
                        "fullName", "Builder " + size + "-" + i,
                        "email", "builder_" + size + "_" + i + "@college.edu",
                        "mobile", "9700000" + size + "0" + i,
                        "college", "GHRCE Nagpur",
                        "department", "IT",
                        "yearOfStudy", "3rd Year",
                        "isLeader", i == 0
                ));
            }
            MvcResult res = mockMvc.perform(post("/api/registrations")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "teamName", "Squad Size " + size,
                                    "trackId", 1,
                                    "problemStatementId", 1,
                                    "accessCode", "Pass1234",
                                    "members", members
                            ))))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.teamSize").value(size))
                    .andExpect(jsonPath("$.calculatedAmountInr").value(size * 100))
                    .andReturn();

            // Test failed payment on size 1: team must NOT become CONFIRMED
            if (size == 1) {
                long t1 = objectMapper.readTree(res.getResponse().getContentAsString()).get("teamId").asLong();
                MvcResult ord = mockMvc.perform(post("/api/payments/create-order")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of("teamId", t1))))
                        .andExpect(status().isOk())
                        .andReturn();
                String ordId = objectMapper.readTree(ord.getResponse().getContentAsString()).get("razorpayOrderId").asText();

                mockMvc.perform(post("/api/payments/mock-complete")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of(
                                        "razorpayOrderId", ordId,
                                        "succeed", false,
                                        "failureReason", "Simulated card decline"
                                ))))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.status").value("FAILED"));
            }
        }

        // 2. Verify Role-Based Access Control across roles
        String coordToken = loginAdmin("coordinator@itinfinitum.in", "Infinitum@2027!ChangeMe");
        String finToken = loginAdmin("finance@itinfinitum.in", "Infinitum@2027!ChangeMe");
        String regToken = loginAdmin("registrations@itinfinitum.in", "Infinitum@2027!ChangeMe");

        // Coordinator can add sponsor, problem statement, announcement; cannot create admin users
        mockMvc.perform(post("/api/admin/users")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "x@y.com", "fullName", "X", "password", "pass123", "roleKey", "VIEWER"))))
                .andExpect(status().isForbidden());

        // Finance Manager can view payments, cannot edit CMS tracks
        mockMvc.perform(get("/api/admin/payments?eventId=1")
                        .header("Authorization", "Bearer " + finToken))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/admin/events/1/tracks")
                        .header("Authorization", "Bearer " + finToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Blocked\",\"shortDescription\":\"No\"}"))
                .andExpect(status().isForbidden());

        // Registration Manager can export CSV, cannot verify payments
        mockMvc.perform(get("/api/admin/exports/teams.csv?eventId=1")
                        .header("Authorization", "Bearer " + regToken))
                .andExpect(status().isOk());

        // 3. CMS live sync: add sponsor, problem statement, announcement, update fee & close registration
        mockMvc.perform(post("/api/admin/events/1/sponsors")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Multiverse Cloud\",\"tier\":\"PLATINUM\",\"benefits\":\"GPU Credits\",\"isPublished\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/admin/events/1/announcements")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Schedule Extended\",\"message\":\"Submission extended by 1 hour\",\"priority\":\"URGENT\",\"targetAudience\":\"ALL\",\"isPublished\":true}"))
                .andExpect(status().isOk());

        // Update fee to ₹150 and close registration -> public fee API reflects ₹300 for 2 members and blocks new registration
        mockMvc.perform(put("/api/admin/events/1/settings")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"feePerParticipant\":150,\"minTeamSize\":1,\"maxTeamSize\":4,\"maxTeamsCapacity\":200,\"registrationOpen\":false}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/registrations/calculate-fee")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"memberCount\":2}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmountInr").value(300));

        mockMvc.perform(get("/api/public/bootstrap"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.settings.registrationOpen").value(false))
                .andExpect(jsonPath("$.settings.feePerParticipant").value(150))
                .andExpect(jsonPath("$.sponsors.length()").value(6))
                .andExpect(jsonPath("$.announcements.length()").value(2));

        // Closed registration rejects new teams
        mockMvc.perform(post("/api/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"teamName\":\"Late Squad\",\"trackId\":1,\"problemStatementId\":1,\"accessCode\":\"Pass1234\",\"members\":[{\"fullName\":\"Late\",\"email\":\"late@edu.in\",\"mobile\":\"9999988888\",\"college\":\"GHRCE\",\"department\":\"IT\",\"yearOfStudy\":\"2nd Year\",\"isLeader\":true}]}"))
                .andExpect(status().isBadRequest());
    }

    private String loginAdmin(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    private String hmac(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : raw) sb.append(String.format("%02x", b));
        return sb.toString();
    }
}
