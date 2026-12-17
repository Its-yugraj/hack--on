package edu.ghrce.itinfinitum.controller;

import edu.ghrce.itinfinitum.dto.AdminDtos.*;
import edu.ghrce.itinfinitum.dto.PaymentDtos.PaymentRecordDto;
import edu.ghrce.itinfinitum.dto.RegistrationDtos.TeamRegistrationResponse;
import edu.ghrce.itinfinitum.entity.Participant;
import edu.ghrce.itinfinitum.entity.Registration;
import edu.ghrce.itinfinitum.entity.Team;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.ParticipantRepository;
import edu.ghrce.itinfinitum.repository.RegistrationRepository;
import edu.ghrce.itinfinitum.repository.TeamRepository;
import edu.ghrce.itinfinitum.security.AuthPrincipal;
import edu.ghrce.itinfinitum.service.AdminOperationsService;
import edu.ghrce.itinfinitum.service.PdfGenerationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminOperationsController {

    private final AdminOperationsService opsService;
    private final TeamRepository teamRepository;
    private final RegistrationRepository registrationRepository;
    private final ParticipantRepository participantRepository;
    private final PdfGenerationService pdfService;

    public AdminOperationsController(
            AdminOperationsService opsService,
            TeamRepository teamRepository,
            RegistrationRepository registrationRepository,
            ParticipantRepository participantRepository,
            PdfGenerationService pdfService) {
        this.opsService = opsService;
        this.teamRepository = teamRepository;
        this.registrationRepository = registrationRepository;
        this.participantRepository = participantRepository;
        this.pdfService = pdfService;
    }

    @GetMapping("/analytics")
    public AnalyticsDto getAnalytics(@RequestParam Long eventId) {
        return opsService.getAnalytics(eventId);
    }

    @GetMapping("/registrations")
    public List<TeamRegistrationResponse> listTeams(
            @RequestParam Long eventId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long trackId,
            @RequestParam(required = false) String search) {
        return opsService.listTeams(eventId, status, trackId, search);
    }

    @PutMapping("/registrations/{teamId}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'REGISTRATION_MANAGER')")
    public TeamRegistrationResponse updateTeamStatus(
            @PathVariable Long teamId,
            @Valid @RequestBody UpdateTeamStatusRequest req,
            HttpServletRequest http) {
        return opsService.updateTeamStatus(teamId, req, http.getRemoteAddr());
    }

    @GetMapping("/registrations/{teamId}/pdf")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> downloadTeamRecordPdf(@PathVariable Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"));
        Registration reg = registrationRepository.findByTeamId(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration missing"));
        List<Participant> parts = participantRepository.findByTeamIdOrderByIsLeaderDescIdAsc(teamId);
        byte[] pdf = pdfService.generateTeamConfirmationPdf(team, reg, parts);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + team.getTeamCode() + "-record.pdf")
                .body(pdf);
    }

    @PostMapping("/checkin")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'REGISTRATION_MANAGER', 'EVENT_COORDINATOR')")
    public CheckInResponse checkIn(@RequestBody CheckInRequest req, Authentication auth, HttpServletRequest http) {
        String actor = (auth != null && auth.getPrincipal() instanceof AuthPrincipal p) ? p.identifier() : "admin";
        return opsService.checkInTeam(req, actor, http.getRemoteAddr());
    }

    @PutMapping("/leaderboard/{teamId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public Map<String, Object> updateScore(@PathVariable Long teamId, @Valid @RequestBody UpdateScoreRequest req, HttpServletRequest http) {
        return opsService.updateTeamScore(teamId, req, http.getRemoteAddr());
    }

    @PostMapping("/certificates/{eventId}/issue")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR', 'REGISTRATION_MANAGER')")
    public Map<String, Object> issueCertificates(@PathVariable Long eventId, HttpServletRequest http) {
        return opsService.issueParticipationCertificates(eventId, http.getRemoteAddr());
    }

    @GetMapping("/payments")
    public List<PaymentRecordDto> listPayments(@RequestParam Long eventId) {
        return opsService.listPayments(eventId);
    }

    @PostMapping("/payments/{paymentId}/verify")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'FINANCE_MANAGER')")
    public PaymentRecordDto manualVerifyPayment(@PathVariable Long paymentId, Authentication auth, HttpServletRequest http) {
        String actor = (auth != null && auth.getPrincipal() instanceof AuthPrincipal p) ? p.identifier() : "finance";
        return opsService.manualVerifyPayment(paymentId, actor, http.getRemoteAddr());
    }

    @GetMapping("/exports/teams.csv")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'REGISTRATION_MANAGER', 'FINANCE_MANAGER')")
    public ResponseEntity<byte[]> exportCsv(@RequestParam Long eventId) {
        byte[] data = opsService.exportTeamsCsv(eventId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=it-infinitum-registrations.csv")
                .body(data);
    }

    @GetMapping("/exports/teams.xlsx")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'REGISTRATION_MANAGER', 'FINANCE_MANAGER')")
    public ResponseEntity<byte[]> exportExcel(@RequestParam Long eventId) {
        byte[] data = opsService.exportTeamsExcel(eventId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=it-infinitum-registrations.xlsx")
                .body(data);
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public List<AdminUserDto> listUsers() {
        return opsService.listAdminUsers();
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public AdminUserDto createUser(@Valid @RequestBody CreateAdminUserRequest req, HttpServletRequest http) {
        return opsService.createAdminUser(req, http.getRemoteAddr());
    }

    @PatchMapping("/users/{userId}/toggle")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public AdminUserDto toggleUser(@PathVariable Long userId, HttpServletRequest http) {
        return opsService.toggleAdminUser(userId, http.getRemoteAddr());
    }

    @GetMapping("/audit-logs")
    public List<AuditLogDto> listAuditLogs(@RequestParam(required = false) Long eventId) {
        return opsService.listAuditLogs(eventId);
    }
}
