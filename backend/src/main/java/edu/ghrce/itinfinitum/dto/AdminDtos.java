package edu.ghrce.itinfinitum.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class AdminDtos {

    public record AnalyticsDto(
            long totalTeams,
            long totalParticipants,
            long paidRegistrations,
            long pendingPayments,
            long failedPayments,
            long checkedInTeams,
            long totalRevenuePaise,
            long totalRevenueInr,
            int maxCapacity,
            double capacityPercent,
            List<NameCount> collegeWise,
            List<NameCount> teamSizeDistribution,
            List<NameCount> trackWise
    ) {}

    public record NameCount(String label, long count) {}

    public record UpdateTeamStatusRequest(
            @NotBlank String registrationStatus,
            String notes
    ) {}

    public record CheckInRequest(
            String teamCode,
            String qrToken
    ) {}

    public record CheckInResponse(
            String teamCode,
            String teamName,
            Integer teamSize,
            String trackName,
            boolean checkedIn,
            LocalDateTime checkedInAt,
            String checkedInBy,
            String message
    ) {}

    public record UpdateScoreRequest(
            @NotNull Double score,
            Integer rankPosition
    ) {}

    public record CreateAdminUserRequest(
            @NotBlank @Email String email,
            @NotBlank String fullName,
            @NotBlank String password,
            @NotBlank String roleKey
    ) {}

    public record AdminUserDto(
            Long id,
            String email,
            String fullName,
            String roleKey,
            String roleDisplayName,
            Boolean active,
            LocalDateTime lastLoginAt
    ) {}

    public record AuditLogDto(
            Long id,
            Long eventId,
            String actorEmail,
            String actorRole,
            String action,
            String entityType,
            String entityId,
            String detailsJson,
            String ipAddress,
            LocalDateTime createdAt
    ) {}

    public record CmsVersionDto(
            Long id,
            Long versionNumber,
            String changeSummary,
            String createdBy,
            LocalDateTime createdAt,
            Map<String, Object> snapshot
    ) {}

    public record MediaAssetDto(
            Long id,
            String originalFilename,
            String storedFilename,
            String contentType,
            Long sizeBytes,
            String category,
            String publicUrl,
            String uploadedBy,
            LocalDateTime createdAt
    ) {}
}
