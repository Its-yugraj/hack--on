package edu.ghrce.itinfinitum.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "event_settings")
public class EventSettings {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false, unique = true)
    private Event event;

    @Column(name = "fee_per_participant", nullable = false)
    private Integer feePerParticipant = 100;

    @Column(nullable = false, length = 10)
    private String currency = "INR";

    @Column(name = "min_team_size", nullable = false)
    private Integer minTeamSize = 1;

    @Column(name = "max_team_size", nullable = false)
    private Integer maxTeamSize = 4;

    @Column(name = "max_teams_capacity", nullable = false)
    private Integer maxTeamsCapacity = 150;

    @Column(name = "registration_open", nullable = false)
    private Boolean registrationOpen = true;

    @Column(name = "registration_start_at")
    private LocalDateTime registrationStartAt;

    @Column(name = "registration_end_at")
    private LocalDateTime registrationEndAt;

    @Column(name = "require_problem_statement", nullable = false)
    private Boolean requireProblemStatement = true;

    @Column(name = "allow_participant_edits", nullable = false)
    private Boolean allowParticipantEdits = true;

    @Column(name = "certificates_enabled", nullable = false)
    private Boolean certificatesEnabled = false;

    @Column(name = "leaderboard_enabled", nullable = false)
    private Boolean leaderboardEnabled = false;

    @Column(name = "check_in_enabled", nullable = false)
    private Boolean checkInEnabled = true;

    @Column(name = "razorpay_test_mode", nullable = false)
    private Boolean razorpayTestMode = true;

    @Column(name = "team_id_prefix", nullable = false, length = 20)
    private String teamIdPrefix = "ITI27";

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    public void preUpdate() { this.updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Event getEvent() { return event; }
    public void setEvent(Event event) { this.event = event; }
    public Integer getFeePerParticipant() { return feePerParticipant; }
    public void setFeePerParticipant(Integer feePerParticipant) { this.feePerParticipant = feePerParticipant; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public Integer getMinTeamSize() { return minTeamSize; }
    public void setMinTeamSize(Integer minTeamSize) { this.minTeamSize = minTeamSize; }
    public Integer getMaxTeamSize() { return maxTeamSize; }
    public void setMaxTeamSize(Integer maxTeamSize) { this.maxTeamSize = maxTeamSize; }
    public Integer getMaxTeamsCapacity() { return maxTeamsCapacity; }
    public void setMaxTeamsCapacity(Integer maxTeamsCapacity) { this.maxTeamsCapacity = maxTeamsCapacity; }
    public Boolean getRegistrationOpen() { return registrationOpen; }
    public void setRegistrationOpen(Boolean registrationOpen) { this.registrationOpen = registrationOpen; }
    public LocalDateTime getRegistrationStartAt() { return registrationStartAt; }
    public void setRegistrationStartAt(LocalDateTime registrationStartAt) { this.registrationStartAt = registrationStartAt; }
    public LocalDateTime getRegistrationEndAt() { return registrationEndAt; }
    public void setRegistrationEndAt(LocalDateTime registrationEndAt) { this.registrationEndAt = registrationEndAt; }
    public Boolean getRequireProblemStatement() { return requireProblemStatement; }
    public void setRequireProblemStatement(Boolean requireProblemStatement) { this.requireProblemStatement = requireProblemStatement; }
    public Boolean getAllowParticipantEdits() { return allowParticipantEdits; }
    public void setAllowParticipantEdits(Boolean allowParticipantEdits) { this.allowParticipantEdits = allowParticipantEdits; }
    public Boolean getCertificatesEnabled() { return certificatesEnabled; }
    public void setCertificatesEnabled(Boolean certificatesEnabled) { this.certificatesEnabled = certificatesEnabled; }
    public Boolean getLeaderboardEnabled() { return leaderboardEnabled; }
    public void setLeaderboardEnabled(Boolean leaderboardEnabled) { this.leaderboardEnabled = leaderboardEnabled; }
    public Boolean getCheckInEnabled() { return checkInEnabled; }
    public void setCheckInEnabled(Boolean checkInEnabled) { this.checkInEnabled = checkInEnabled; }
    public Boolean getRazorpayTestMode() { return razorpayTestMode; }
    public void setRazorpayTestMode(Boolean razorpayTestMode) { this.razorpayTestMode = razorpayTestMode; }
    public String getTeamIdPrefix() { return teamIdPrefix; }
    public void setTeamIdPrefix(String teamIdPrefix) { this.teamIdPrefix = teamIdPrefix; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
