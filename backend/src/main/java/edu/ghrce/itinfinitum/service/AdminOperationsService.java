package edu.ghrce.itinfinitum.service;

import edu.ghrce.itinfinitum.dto.AdminDtos.*;
import edu.ghrce.itinfinitum.dto.PaymentDtos.PaymentRecordDto;
import edu.ghrce.itinfinitum.dto.RegistrationDtos.TeamRegistrationResponse;
import edu.ghrce.itinfinitum.entity.*;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.*;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class AdminOperationsService {

    private final EventRepository eventRepository;
    private final EventSettingsRepository settingsRepository;
    private final TeamRepository teamRepository;
    private final ParticipantRepository participantRepository;
    private final RegistrationRepository registrationRepository;
    private final PaymentRepository paymentRepository;
    private final CertificateRepository certificateRepository;
    private final UserRepository userRepository;
    private final AdminRoleRepository roleRepository;
    private final AuditLogRepository auditLogRepository;
    private final RegistrationService registrationService;
    private final RazorpayPaymentService paymentService;
    private final AdminCmsService adminCmsService;
    private final AuditService auditService;
    private final PasswordEncoder passwordEncoder;

    public AdminOperationsService(
            EventRepository eventRepository,
            EventSettingsRepository settingsRepository,
            TeamRepository teamRepository,
            ParticipantRepository participantRepository,
            RegistrationRepository registrationRepository,
            PaymentRepository paymentRepository,
            CertificateRepository certificateRepository,
            UserRepository userRepository,
            AdminRoleRepository roleRepository,
            AuditLogRepository auditLogRepository,
            RegistrationService registrationService,
            RazorpayPaymentService paymentService,
            AdminCmsService adminCmsService,
            AuditService auditService,
            PasswordEncoder passwordEncoder) {
        this.eventRepository = eventRepository;
        this.settingsRepository = settingsRepository;
        this.teamRepository = teamRepository;
        this.participantRepository = participantRepository;
        this.registrationRepository = registrationRepository;
        this.paymentRepository = paymentRepository;
        this.certificateRepository = certificateRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.auditLogRepository = auditLogRepository;
        this.registrationService = registrationService;
        this.paymentService = paymentService;
        this.adminCmsService = adminCmsService;
        this.auditService = auditService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public AnalyticsDto getAnalytics(Long eventId) {
        EventSettings settings = settingsRepository.findByEventId(eventId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Settings missing"));

        long totalTeams = teamRepository.countByEventId(eventId);
        long totalParticipants = participantRepository.countByEventId(eventId);
        long paidRegistrations = registrationRepository.countByEventIdAndStatus(eventId, "PAID");
        long pendingPayments = registrationRepository.countByEventIdAndStatus(eventId, "PENDING_PAYMENT");
        long failedPayments = paymentRepository.countByEventIdAndStatus(eventId, "FAILED");
        long checkedInTeams = teamRepository.countByEventIdAndRegistrationStatusIn(eventId, List.of("CHECKED_IN"));
        long revenuePaise = Optional.ofNullable(paymentRepository.sumCapturedRevenuePaise(eventId)).orElse(0L);

        int maxCap = Math.max(1, settings.getMaxTeamsCapacity());
        double capPct = Math.min(100.0, (totalTeams * 100.0) / maxCap);

        List<NameCount> collegeWise = participantRepository.countByCollege(eventId).stream()
                .map(row -> new NameCount(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();
        List<NameCount> sizeDist = teamRepository.countByTeamSize(eventId).stream()
                .map(row -> new NameCount(row[0] + " Member(s)", ((Number) row[1]).longValue()))
                .toList();
        List<NameCount> trackWise = teamRepository.countByTrack(eventId).stream()
                .map(row -> new NameCount(String.valueOf(row[0]), ((Number) row[1]).longValue()))
                .toList();

        return new AnalyticsDto(
                totalTeams, totalParticipants, paidRegistrations, pendingPayments, failedPayments,
                checkedInTeams, revenuePaise, revenuePaise / 100L, maxCap, Math.round(capPct * 10.0) / 10.0,
                collegeWise, sizeDist, trackWise
        );
    }

    @Transactional(readOnly = true)
    public List<TeamRegistrationResponse> listTeams(Long eventId, String status, Long trackId, String search) {
        List<Team> teams = teamRepository.findByEventIdOrderByCreatedAtDesc(eventId);
        String q = search != null ? search.trim().toLowerCase() : "";

        return teams.stream()
                .filter(t -> status == null || status.isBlank() || status.equalsIgnoreCase("ALL")
                        || status.equalsIgnoreCase(t.getRegistrationStatus()))
                .filter(t -> trackId == null || (t.getTrack() != null && t.getTrack().getId().equals(trackId)))
                .filter(t -> q.isEmpty()
                        || t.getTeamCode().toLowerCase().contains(q)
                        || t.getTeamName().toLowerCase().contains(q)
                        || t.getLeaderName().toLowerCase().contains(q)
                        || t.getLeaderEmail().toLowerCase().contains(q)
                        || t.getLeaderMobile().contains(q))
                .map(t -> {
                    Registration reg = registrationRepository.findByTeamId(t.getId()).orElse(new Registration());
                    List<Participant> parts = participantRepository.findByTeamIdOrderByIsLeaderDescIdAsc(t.getId());
                    List<Payment> pays = paymentRepository.findByTeamIdOrderByCreatedAtDesc(t.getId());
                    String payStatus = pays.isEmpty() ? reg.getStatus() : pays.get(0).getStatus();
                    return registrationService.toTeamResponse(t, reg, parts, payStatus);
                })
                .toList();
    }

    @Transactional
    public TeamRegistrationResponse updateTeamStatus(Long teamId, UpdateTeamStatusRequest req, String ip) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"));
        String nextStatus = req.registrationStatus().toUpperCase();
        team.setRegistrationStatus(nextStatus);
        teamRepository.save(team);

        Registration reg = registrationRepository.findByTeamId(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration missing"));
        if ("CONFIRMED".equals(nextStatus) || "CHECKED_IN".equals(nextStatus)) {
            reg.setStatus("PAID");
            if (reg.getConfirmedAt() == null) reg.setConfirmedAt(LocalDateTime.now());
        } else if ("CANCELLED".equals(nextStatus)) {
            reg.setStatus("CANCELLED");
        }
        if (req.notes() != null) reg.setNotes(req.notes());
        registrationRepository.save(reg);

        auditService.log(team.getEvent().getId(), "UPDATE_TEAM_STATUS", "TEAM", team.getTeamCode(), req, ip);
        adminCmsService.evictAndBroadcast(team.getEvent(), "Team status updated");
        List<Participant> parts = participantRepository.findByTeamIdOrderByIsLeaderDescIdAsc(teamId);
        return registrationService.toTeamResponse(team, reg, parts, reg.getStatus());
    }

    @Transactional
    public CheckInResponse checkInTeam(CheckInRequest req, String actorEmail, String ip) {
        Team team = null;
        if (req.qrToken() != null && !req.qrToken().isBlank()) {
            String raw = req.qrToken().trim();
            String token = raw.startsWith("ITINF:") ? raw.substring(raw.lastIndexOf(':') + 1) : raw;
            team = teamRepository.findByQrToken(token)
                    .or(() -> teamRepository.findByTeamCodeIgnoreCase(raw))
                    .orElse(null);
        } else if (req.teamCode() != null && !req.teamCode().isBlank()) {
            team = teamRepository.findByTeamCodeIgnoreCase(req.teamCode().trim()).orElse(null);
        }

        if (team == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "No matching team found for QR token / Team ID.");
        }
        if (!"CONFIRMED".equals(team.getRegistrationStatus()) && !"CHECKED_IN".equals(team.getRegistrationStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Team payment is not confirmed (" + team.getRegistrationStatus() + ").");
        }

        boolean alreadyCheckedIn = Boolean.TRUE.equals(team.getCheckedIn());
        if (!alreadyCheckedIn) {
            LocalDateTime now = LocalDateTime.now();
            team.setCheckedIn(true);
            team.setCheckedInAt(now);
            team.setCheckedInBy(actorEmail);
            team.setRegistrationStatus("CHECKED_IN");
            teamRepository.save(team);

            List<Participant> parts = participantRepository.findByTeamIdOrderByIsLeaderDescIdAsc(team.getId());
            for (Participant p : parts) {
                p.setCheckedIn(true);
                p.setCheckedInAt(now);
                participantRepository.save(p);
            }
            auditService.log(team.getEvent().getId(), "CHECK_IN_TEAM", "TEAM", team.getTeamCode(), Map.of("by", actorEmail), ip);
            adminCmsService.evictAndBroadcast(team.getEvent(), "Team checked in: " + team.getTeamCode());
        }

        return new CheckInResponse(
                team.getTeamCode(),
                team.getTeamName(),
                team.getTeamSize(),
                team.getTrack() != null ? team.getTrack().getName() : "Open",
                true,
                team.getCheckedInAt(),
                team.getCheckedInBy(),
                alreadyCheckedIn ? "Team was already checked in." : "Check-in verified and recorded!"
        );
    }

    @Transactional
    public Map<String, Object> updateTeamScore(Long teamId, UpdateScoreRequest req, String ip) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"));
        team.setScore(req.score());
        team.setRankPosition(req.rankPosition());
        teamRepository.save(team);
        auditService.log(team.getEvent().getId(), "UPDATE_LEADERBOARD_SCORE", "TEAM", team.getTeamCode(), req, ip);
        adminCmsService.evictAndBroadcast(team.getEvent(), "Leaderboard updated");
        return Map.of("teamCode", team.getTeamCode(), "score", team.getScore(), "rankPosition", Optional.ofNullable(team.getRankPosition()).orElse(0));
    }

    @Transactional
    public Map<String, Object> issueParticipationCertificates(Long eventId, String ip) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event not found"));
        EventSettings settings = settingsRepository.findByEventId(eventId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Settings missing"));

        settings.setCertificatesEnabled(true);
        settingsRepository.save(settings);

        List<Team> eligibleTeams = teamRepository.findByEventIdOrderByCreatedAtDesc(eventId).stream()
                .filter(t -> "CONFIRMED".equals(t.getRegistrationStatus()) || "CHECKED_IN".equals(t.getRegistrationStatus()))
                .toList();

        int issued = 0;
        for (Team team : eligibleTeams) {
            List<Participant> parts = participantRepository.findByTeamIdOrderByIsLeaderDescIdAsc(team.getId());
            for (Participant p : parts) {
                if (certificateRepository.findByParticipantIdAndCertificateType(p.getId(), "PARTICIPATION").isEmpty()) {
                    Certificate cert = new Certificate();
                    cert.setEvent(event);
                    cert.setTeam(team);
                    cert.setParticipant(p);
                    cert.setCertificateCode("CERT-" + team.getTeamCode() + "-" + p.getId());
                    cert.setCertificateType("PARTICIPATION");
                    certificateRepository.save(cert);
                    issued++;
                }
            }
        }
        auditService.log(eventId, "ISSUE_CERTIFICATES", "CERTIFICATE", String.valueOf(eventId), Map.of("newlyIssued", issued), ip);
        adminCmsService.evictAndBroadcast(event, "Certificates issued");
        return Map.of("newlyIssued", issued, "certificatesEnabled", true);
    }

    @Transactional(readOnly = true)
    public List<PaymentRecordDto> listPayments(Long eventId) {
        return paymentRepository.findByEventIdOrderByCreatedAtDesc(eventId).stream()
                .map(paymentService::toDto)
                .toList();
    }

    @Transactional
    public PaymentRecordDto manualVerifyPayment(Long paymentId, String actorEmail, String ip) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment record not found"));
        if (!"CAPTURED".equals(payment.getStatus())) {
            LocalDateTime now = LocalDateTime.now();
            payment.setStatus("CAPTURED");
            payment.setPaymentMethod("MANUAL_ADMIN_VERIFIED");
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

            auditService.log(payment.getEvent().getId(), "MANUAL_VERIFY_PAYMENT", "PAYMENT",
                    payment.getRazorpayOrderId(), Map.of("verifiedBy", actorEmail), ip);
            adminCmsService.evictAndBroadcast(payment.getEvent(), "Payment verified by admin");
        }
        return paymentService.toDto(payment);
    }

    @Transactional(readOnly = true)
    public byte[] exportTeamsCsv(Long eventId) {
        List<TeamRegistrationResponse> teams = listTeams(eventId, null, null, null);
        StringBuilder sb = new StringBuilder();
        sb.append("Team ID,Team Name,Status,Payment Status,Track,Problem Code,Size,Amount (INR),Leader Name,Leader Email,Leader Mobile,Participants\n");
        for (TeamRegistrationResponse t : teams) {
            String members = t.participants().stream()
                    .map(p -> p.fullName() + " (" + p.college() + " - " + p.department() + " " + p.yearOfStudy() + ")")
                    .reduce((a, b) -> a + " | " + b).orElse("");
            sb.append(csv(t.teamCode())).append(',')
                    .append(csv(t.teamName())).append(',')
                    .append(csv(t.registrationStatus())).append(',')
                    .append(csv(t.paymentStatus())).append(',')
                    .append(csv(t.trackName())).append(',')
                    .append(csv(t.problemStatementCode())).append(',')
                    .append(t.teamSize()).append(',')
                    .append(t.calculatedAmountInr()).append(',')
                    .append(csv(t.participants().isEmpty() ? "" : t.participants().get(0).fullName())).append(',')
                    .append(csv(t.participants().isEmpty() ? "" : t.participants().get(0).email())).append(',')
                    .append(csv(t.participants().isEmpty() ? "" : t.participants().get(0).mobile())).append(',')
                    .append(csv(members)).append('\n');
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Transactional(readOnly = true)
    public byte[] exportTeamsExcel(Long eventId) {
        List<TeamRegistrationResponse> teams = listTeams(eventId, null, null, null);
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Registrations");
            String[] cols = {"Team ID", "Team Name", "Reg Status", "Pay Status", "Track", "PS Code", "Size", "Amount (INR)", "Participant", "Email", "Mobile", "College", "Department", "Year", "Role"};
            Row header = sheet.createRow(0);
            CellStyle headerStyle = wb.createCellStyle();
            Font f = wb.createFont();
            f.setBold(true);
            headerStyle.setFont(f);
            for (int i = 0; i < cols.length; i++) {
                Cell cell = header.createCell(i);
                cell.setCellValue(cols[i]);
                cell.setCellStyle(headerStyle);
            }

            int r = 1;
            for (TeamRegistrationResponse t : teams) {
                for (var p : t.participants()) {
                    Row row = sheet.createRow(r++);
                    row.createCell(0).setCellValue(t.teamCode());
                    row.createCell(1).setCellValue(t.teamName());
                    row.createCell(2).setCellValue(t.registrationStatus());
                    row.createCell(3).setCellValue(t.paymentStatus());
                    row.createCell(4).setCellValue(t.trackName());
                    row.createCell(5).setCellValue(t.problemStatementCode() != null ? t.problemStatementCode() : "");
                    row.createCell(6).setCellValue(t.teamSize());
                    row.createCell(7).setCellValue(t.calculatedAmountInr());
                    row.createCell(8).setCellValue(p.fullName());
                    row.createCell(9).setCellValue(p.email());
                    row.createCell(10).setCellValue(p.mobile());
                    row.createCell(11).setCellValue(p.college());
                    row.createCell(12).setCellValue(p.department());
                    row.createCell(13).setCellValue(p.yearOfStudy());
                    row.createCell(14).setCellValue(Boolean.TRUE.equals(p.isLeader()) ? "Leader" : "Member");
                }
            }
            wb.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to export Excel workbook");
        }
    }

    @Transactional(readOnly = true)
    public List<AdminUserDto> listAdminUsers() {
        return userRepository.findAll().stream()
                .map(u -> new AdminUserDto(
                        u.getId(), u.getEmail(), u.getFullName(),
                        u.getRole() != null ? u.getRole().getRoleKey() : "VIEWER",
                        u.getRole() != null ? u.getRole().getDisplayName() : "Viewer",
                        u.getActive(), u.getLastLoginAt()))
                .toList();
    }

    @Transactional
    public AdminUserDto createAdminUser(CreateAdminUserRequest req, String ip) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "An admin user with this email already exists.");
        }
        AdminRole role = roleRepository.findByRoleKey(req.roleKey().toUpperCase())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid roleKey: " + req.roleKey()));
        User user = new User();
        user.setEmail(req.email().trim().toLowerCase());
        user.setFullName(req.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(role);
        user.setActive(true);
        user = userRepository.save(user);
        auditService.log(null, "CREATE_ADMIN_USER", "USER", user.getEmail(), Map.of("role", role.getRoleKey()), ip);
        return new AdminUserDto(user.getId(), user.getEmail(), user.getFullName(), role.getRoleKey(), role.getDisplayName(), user.getActive(), user.getLastLoginAt());
    }

    @Transactional
    public AdminUserDto toggleAdminUser(Long userId, String ip) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        user.setActive(!Boolean.TRUE.equals(user.getActive()));
        user = userRepository.save(user);
        auditService.log(null, "TOGGLE_ADMIN_USER", "USER", user.getEmail(), Map.of("active", user.getActive()), ip);
        return new AdminUserDto(user.getId(), user.getEmail(), user.getFullName(),
                user.getRole().getRoleKey(), user.getRole().getDisplayName(), user.getActive(), user.getLastLoginAt());
    }

    @Transactional(readOnly = true)
    public List<AuditLogDto> listAuditLogs(Long eventId) {
        var page = eventId != null
                ? auditLogRepository.findByEventIdOrderByCreatedAtDesc(eventId, PageRequest.of(0, 100))
                : auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 100));
        return page.getContent().stream()
                .map(l -> new AuditLogDto(l.getId(), l.getEventId(), l.getActorEmail(), l.getActorRole(),
                        l.getAction(), l.getEntityType(), l.getEntityId(), l.getDetailsJson(),
                        l.getIpAddress(), l.getCreatedAt()))
                .toList();
    }

    private String csv(String s) {
        if (s == null) return "\"\"";
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }
}
