package edu.ghrce.itinfinitum.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

public class PaymentDtos {

    public record CreateOrderRequest(
            @NotNull Long teamId
    ) {}

    public record CreateOrderResponse(
            String razorpayOrderId,
            String razorpayKeyId,
            Long amountPaise,
            Integer amountInr,
            String currency,
            String receiptNumber,
            String teamCode,
            String teamName,
            String leaderName,
            String leaderEmail,
            String leaderMobile,
            boolean mockMode
    ) {}

    public record VerifyPaymentRequest(
            @NotBlank String razorpayOrderId,
            @NotBlank String razorpayPaymentId,
            @NotBlank String razorpaySignature
    ) {}

    public record PaymentFailureRequest(
            @NotBlank String razorpayOrderId,
            String reason
    ) {}

    public record MockCompleteRequest(
            @NotBlank String razorpayOrderId,
            boolean succeed,
            String failureReason
    ) {}

    public record PaymentRecordDto(
            Long id,
            String razorpayOrderId,
            String razorpayPaymentId,
            Long amountPaise,
            Integer amountInr,
            String currency,
            String status,
            String paymentMethod,
            String failureReason,
            String receiptNumber,
            LocalDateTime verifiedAt,
            LocalDateTime createdAt,
            String teamCode,
            String teamName
    ) {}
}
