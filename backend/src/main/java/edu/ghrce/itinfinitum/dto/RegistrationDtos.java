package edu.ghrce.itinfinitum.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.List;

public class RegistrationDtos {

    public record MemberInput(
            @NotBlank @Size(max = 150) String fullName,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Pattern(regexp = "^[0-9]{10}$", message = "Mobile number must be exactly 10 digits") String mobile,
            @NotBlank @Size(max = 250) String college,
            @NotBlank @Size(max = 150) String department,
            @NotBlank @Size(max = 50) String yearOfStudy,
            Boolean isLeader
    ) {}

    public record CreateTeamRegistrationRequest(
            String eventSlug,
            @NotBlank @Size(min = 2, max = 150) String teamName,
            @NotNull Long trackId,
            Long problemStatementId,
            @NotBlank @Size(min = 4, max = 64) String accessCode,
            @NotEmpty @Valid List<MemberInput> members
    ) {}

    public record FeeCalculationRequest(
            String eventSlug,
            @NotNull @Min(1) Integer memberCount
    ) {}

    public record FeeCalculationResponse(
            Integer memberCount,
            Integer feePerParticipant,
            Integer totalAmountInr,
            Long totalAmountPaise,
            String currency
    ) {}

    public record ParticipantDto(
            Long id,
            String fullName,
            String email,
            String mobile,
            String college,
            String department,
            String yearOfStudy,
            Boolean isLeader,
            Boolean checkedIn,
            LocalDateTime checkedInAt
    ) {}

    public record TeamRegistrationResponse(
            Long teamId,
            String teamCode,
            String teamName,
            String registrationNumber,
            String registrationStatus,
            String paymentStatus,
            Integer teamSize,
            Long calculatedAmountPaise,
            Integer calculatedAmountInr,
            String currency,
            String trackName,
            String problemStatementCode,
            String problemStatementTitle,
            String qrToken,
            List<ParticipantDto> participants,
            LocalDateTime createdAt
    ) {}

    public record UpdateParticipantDetailsRequest(
            Long problemStatementId,
            @NotEmpty @Valid List<MemberUpdateInput> members
    ) {}

    public record MemberUpdateInput(
            @NotNull Long participantId,
            @NotBlank @Size(max = 150) String fullName,
            @NotBlank @Size(max = 250) String college,
            @NotBlank @Size(max = 150) String department,
            @NotBlank @Size(max = 50) String yearOfStudy
    ) {}

    public record ParticipantDashboardDto(
            CmsDtos.EventSummaryDto event,
            CmsDtos.EventSettingsDto settings,
            TeamRegistrationResponse team,
            String qrCodeBase64,
            List<PaymentDtos.PaymentRecordDto> payments,
            List<CmsDtos.TimelineEventDto> timeline,
            List<CmsDtos.AnnouncementDto> announcements,
            List<CertificateDto> certificates
    ) {}

    public record CertificateDto(
            Long id,
            Long participantId,
            String participantName,
            String certificateCode,
            String certificateType,
            LocalDateTime issuedAt,
            Integer downloadCount
    ) {}
}
