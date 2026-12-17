package edu.ghrce.itinfinitum.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class CmsDtos {

    public record EventSummaryDto(
            Long id,
            String slug,
            Integer editionYear,
            String name,
            String tagline,
            String description,
            LocalDateTime eventStartAt,
            LocalDateTime eventEndAt,
            LocalDateTime countdownAt,
            String venue,
            String location,
            String totalPrizePool,
            String status,
            Boolean isDefault,
            Long cmsVersion,
            LocalDateTime publishedAt
    ) {}

    public record EventSettingsDto(
            Integer feePerParticipant,
            String currency,
            Integer minTeamSize,
            Integer maxTeamSize,
            Integer maxTeamsCapacity,
            Boolean registrationOpen,
            LocalDateTime registrationStartAt,
            LocalDateTime registrationEndAt,
            Boolean requireProblemStatement,
            Boolean allowParticipantEdits,
            Boolean certificatesEnabled,
            Boolean leaderboardEnabled,
            Boolean checkInEnabled,
            Boolean razorpayTestMode,
            String teamIdPrefix
    ) {}

    public record CmsSectionDto(
            Long id,
            String sectionKey,
            String title,
            Integer displayOrder,
            Boolean isEnabled,
            Object content,
            Object draftContent,
            String workflowStatus,
            LocalDateTime scheduledPublishAt,
            String updatedBy,
            LocalDateTime updatedAt
    ) {}

    public record TrackDto(
            Long id,
            String name,
            String slug,
            String icon,
            String shortDescription,
            String detailedDescription,
            String colorAccent,
            Integer displayOrder,
            Boolean isPublished
    ) {}

    public record ProblemStatementDto(
            Long id,
            Long trackId,
            String trackName,
            String code,
            String title,
            String description,
            String difficulty,
            String deliverables,
            Boolean isPublished,
            Integer displayOrder
    ) {}

    public record TimelineEventDto(
            Long id,
            String title,
            String phaseLabel,
            String description,
            LocalDateTime startsAt,
            LocalDateTime endsAt,
            String location,
            Integer displayOrder,
            Boolean isPublished
    ) {}

    public record PrizeDto(
            Long id,
            String title,
            Integer rankOrder,
            String amountDisplay,
            Integer amountValue,
            String category,
            String description,
            String perks,
            Boolean isPublished
    ) {}

    public record SponsorDto(
            Long id,
            String name,
            String tier,
            String logoUrl,
            String websiteUrl,
            String benefits,
            Integer displayOrder,
            Boolean isPublished
    ) {}

    public record FaqDto(
            Long id,
            String question,
            String answer,
            String category,
            Integer displayOrder,
            Boolean isPublished
    ) {}

    public record AnnouncementDto(
            Long id,
            String title,
            String message,
            String priority,
            String targetAudience,
            Boolean isPublished,
            LocalDateTime scheduledPublishAt,
            LocalDateTime publishedAt
    ) {}

    public record LeaderboardEntryDto(
            Integer rank,
            String teamCode,
            String teamName,
            String trackName,
            Double score,
            Boolean checkedIn
    ) {}

    public record PublicBootstrapDto(
            EventSummaryDto event,
            EventSettingsDto settings,
            long registeredTeamsCount,
            long confirmedTeamsCount,
            long totalParticipantsCount,
            Map<String, CmsSectionDto> sections,
            List<CmsSectionDto> orderedSections,
            List<TrackDto> tracks,
            List<ProblemStatementDto> problemStatements,
            List<TimelineEventDto> timeline,
            List<PrizeDto> prizes,
            List<SponsorDto> sponsors,
            List<FaqDto> faqs,
            List<AnnouncementDto> announcements,
            List<LeaderboardEntryDto> leaderboard,
            boolean previewMode,
            String razorpayKeyId,
            boolean razorpayMockMode
    ) {}

    public record CreateEventRequest(
            @NotBlank String slug,
            @NotNull @Min(2025) Integer editionYear,
            @NotBlank String name,
            @NotBlank String tagline,
            @NotBlank String description,
            @NotNull LocalDateTime eventStartAt,
            @NotNull LocalDateTime eventEndAt,
            @NotNull LocalDateTime countdownAt,
            @NotBlank String venue,
            @NotBlank String location,
            @NotBlank String totalPrizePool,
            Boolean cloneFromDefault
    ) {}

    public record UpdateEventRequest(
            @NotBlank String name,
            @NotBlank String tagline,
            @NotBlank String description,
            @NotNull LocalDateTime eventStartAt,
            @NotNull LocalDateTime eventEndAt,
            @NotNull LocalDateTime countdownAt,
            @NotBlank String venue,
            @NotBlank String location,
            @NotBlank String totalPrizePool,
            String status,
            Boolean isDefault
    ) {}

    public record UpdateSectionRequest(
            @NotBlank String title,
            @NotNull Integer displayOrder,
            @NotNull Boolean isEnabled,
            @NotNull Map<String, Object> draftContent,
            Boolean publishNow,
            LocalDateTime scheduledPublishAt
    ) {}

    public record ReorderRequest(@NotNull List<Long> orderedIds) {}
}
