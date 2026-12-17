package edu.ghrce.itinfinitum.service;

import edu.ghrce.itinfinitum.dto.CmsDtos.AnnouncementDto;
import edu.ghrce.itinfinitum.dto.CmsDtos.TimelineEventDto;
import edu.ghrce.itinfinitum.dto.PaymentDtos.PaymentRecordDto;
import edu.ghrce.itinfinitum.dto.RegistrationDtos.*;
import edu.ghrce.itinfinitum.entity.*;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.*;
import edu.ghrce.itinfinitum.security.HtmlSanitizer;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class RegistrationService {

    private final PublicCmsService publicCmsService;
    private final EventSettingsRepository settingsRepository;
    private final TrackRepository trackRepository;
    private final ProblemStatementRepository problemStatementRepository;
    private final TeamRepository teamRepository;
    private final ParticipantRepository participantRepository;
    private final RegistrationRepository registrationRepository;
    private final PaymentRepository paymentRepository;
    private final TimelineEventRepository timelineRepository;
    private final AnnouncementRepository announcementRepository;
    private final CertificateRepository certificateRepository;
    private final PasswordEncoder passwordEncoder;
    private final HtmlSanitizer htmlSanitizer;
    private final PdfGenerationService pdfService;
    private final EmailService emailService;
    private final AdminCmsService adminCmsService;

    public RegistrationService(
            PublicCmsService publicCmsService,
            EventSettingsRepository settingsRepository,
            TrackRepository trackRepository,
            ProblemStatementRepository problemStatementRepository,
            TeamRepository teamRepository,
            ParticipantRepository participantRepository,
            RegistrationRepository registrationRepository,
            PaymentRepository paymentRepository,
            TimelineEventRepository timelineRepository,
            AnnouncementRepository announcementRepository,
            CertificateRepository certificateRepository,
            PasswordEncoder passwordEncoder,
            HtmlSanitizer htmlSanitizer,
            PdfGenerationService pdfService,
            EmailService emailService,
            AdminCmsService adminCmsService) {
        this.publicCmsService = publicCmsService;
        this.settingsRepository = settingsRepository;
        this.trackRepository = trackRepository;
        this.problemStatementRepository = problemStatementRepository;
        this.teamRepository = teamRepository;
        this.participantRepository = participantRepository;
        this.registrationRepository = registrationRepository;
        this.paymentRepository = paymentRepository;
        this.timelineRepository = timelineRepository;
        this.announcementRepository = announcementRepository;
        this.certificateRepository = certificateRepository;
        this.passwordEncoder = passwordEncoder;
        this.htmlSanitizer = htmlSanitizer;
        this.pdfService = pdfService;
        this.emailService = emailService;
        this.adminCmsService = adminCmsService;
    }

    @Transactional(readOnly = true)
    public FeeCalculationResponse calculateFee(String eventSlug, int memberCount) {
        Event event = publicCmsService.resolveEvent(eventSlug);
        EventSettings settings = settingsRepository.findByEventId(event.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event settings not found"));
        if (memberCount < settings.getMinTeamSize() || memberCount > settings.getMaxTeamSize()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Team size must be between " + settings.getMinTeamSize() + " and " + settings.getMaxTeamSize() + " participants.");
        }
        int totalInr = memberCount * settings.getFeePerParticipant();
        return new FeeCalculationResponse(
                memberCount, settings.getFeePerParticipant(), totalInr, totalInr * 100L, settings.getCurrency());
    }

    @Transactional
    public TeamRegistrationResponse registerTeam(CreateTeamRegistrationRequest req) {
        Event event = publicCmsService.resolveEvent(req.eventSlug());
        EventSettings settings = settingsRepository.findByEventId(event.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event settings missing"));

        if (!Boolean.TRUE.equals(settings.getRegistrationOpen())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Registrations are currently closed by the organizers.");
        }
        LocalDateTime now = LocalDateTime.now();
        if (settings.getRegistrationEndAt() != null && now.isAfter(settings.getRegistrationEndAt())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Registration deadline has passed.");
        }

        long activeTeams = teamRepository.countByEventIdAndRegistrationStatusIn(
                event.getId(), List.of("PENDING_PAYMENT", "CONFIRMED", "CHECKED_IN"));
        if (activeTeams >= settings.getMaxTeamsCapacity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Maximum registration capacity (" + settings.getMaxTeamsCapacity() + " teams) reached.");
        }

        int memberCount = req.members().size();
        if (memberCount < settings.getMinTeamSize() || memberCount > settings.getMaxTeamSize()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Team size must be between " + settings.getMinTeamSize() + " and " + settings.getMaxTeamSize() + " participants.");
        }

        String cleanTeamName = htmlSanitizer.stripAllHtml(req.teamName());
        if (teamRepository.existsByEventIdAndTeamNameIgnoreCase(event.getId(), cleanTeamName)) {
            throw new ApiException(HttpStatus.CONFLICT, "Team name '" + cleanTeamName + "' is already registered for this event.");
        }

        Track track = trackRepository.findById(req.trackId())
                .filter(t -> t.getEvent().getId().equals(event.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid hackathon track selected."));

        ProblemStatement ps = null;
        if (req.problemStatementId() != null) {
            ps = problemStatementRepository.findById(req.problemStatementId())
                    .filter(p -> p.getEvent().getId().equals(event.getId()))
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid problem statement selected."));
        } else if (Boolean.TRUE.equals(settings.getRequireProblemStatement())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Selecting a problem statement is required.");
        }

        // Duplicate detection inside payload AND against active participants in DB
        Set<String> seenEmails = new HashSet<>();
        Set<String> seenMobiles = new HashSet<>();
        for (MemberInput m : req.members()) {
            String email = m.email().trim().toLowerCase();
            String mobile = m.mobile().trim();
            if (!seenEmails.add(email)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Duplicate email within team submission: " + email);
            }
            if (!seenMobiles.add(mobile)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Duplicate mobile number within team submission: " + mobile);
            }
            if (participantRepository.existsActiveEmailInEvent(event.getId(), email)) {
                throw new ApiException(HttpStatus.CONFLICT, "Participant email " + email + " is already registered in another active team.");
            }
            if (participantRepository.existsActiveMobileInEvent(event.getId(), mobile)) {
                throw new ApiException(HttpStatus.CONFLICT, "Participant mobile " + mobile + " is already registered in another active team.");
            }
        }

        MemberInput leader = req.members().stream()
                .filter(m -> Boolean.TRUE.equals(m.isLeader()))
                .findFirst()
                .orElse(req.members().get(0));

        String teamCode = generateUniqueTeamCode(settings.getTeamIdPrefix());
        Team team = new Team();
        team.setEvent(event);
        team.setTeamCode(teamCode);
        team.setTeamName(cleanTeamName);
        team.setLeaderName(htmlSanitizer.stripAllHtml(leader.fullName()));
        team.setLeaderEmail(leader.email().trim().toLowerCase());
        team.setLeaderMobile(leader.mobile().trim());
        team.setTrack(track);
        team.setProblemStatement(ps);
        team.setTeamSize(memberCount);
        team.setRegistrationStatus("PENDING_PAYMENT");
        team.setAccessCodeHash(passwordEncoder.encode(req.accessCode()));
        team.setQrToken(UUID.randomUUID().toString().replace("-", ""));
        team = teamRepository.save(team);

        List<Participant> savedParticipants = new ArrayList<>();
        for (int i = 0; i < req.members().size(); i++) {
            MemberInput m = req.members().get(i);
            Participant p = new Participant();
            p.setTeam(team);
            p.setEvent(event);
            p.setFullName(htmlSanitizer.stripAllHtml(m.fullName()));
            p.setEmail(m.email().trim().toLowerCase());
            p.setMobile(m.mobile().trim());
            p.setCollege(htmlSanitizer.stripAllHtml(m.college()));
            p.setDepartment(htmlSanitizer.stripAllHtml(m.department()));
            p.setYearOfStudy(htmlSanitizer.stripAllHtml(m.yearOfStudy()));
            p.setIsLeader(m == leader || (i == 0 && req.members().stream().noneMatch(x -> Boolean.TRUE.equals(x.isLeader()))));
            savedParticipants.add(participantRepository.save(p));
        }

        long amountPaise = (long) memberCount * settings.getFeePerParticipant() * 100L;
        Registration reg = new Registration();
        reg.setEvent(event);
        reg.setTeam(team);
        reg.setRegistrationNumber("REG-" + teamCode);
        reg.setStatus("PENDING_PAYMENT");
        reg.setCalculatedAmountPaise(amountPaise);
        reg.setCurrency(settings.getCurrency());
        reg.setParticipantCount(memberCount);
        reg = registrationRepository.save(reg);

        emailService.sendNotification(
                team.getLeaderEmail(),
                event.getName() + " — Registration Initiated (" + teamCode + ")",
                "Hello " + team.getLeaderName() + ",\n\nTeam '" + team.getTeamName() + "' (" + teamCode + ") has been created.\n"
                        + "Please complete your Razorpay payment of INR " + (amountPaise / 100) + " to confirm your slot.\n"
                        + "Use your Team ID (" + teamCode + "), Leader Email, and Access Code to log into the Participant Dashboard."
        );

        adminCmsService.evictAndBroadcast(event, "New team registered");
        return toTeamResponse(team, reg, savedParticipants, "PENDING_PAYMENT");
    }

    @Transactional(readOnly = true)
    public ParticipantDashboardDto getParticipantDashboard(Long teamId) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"));
        Event event = team.getEvent();
        EventSettings settings = settingsRepository.findByEventId(event.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event settings missing"));
        Registration reg = registrationRepository.findByTeamId(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration record missing"));

        List<Participant> participants = participantRepository.findByTeamIdOrderByIsLeaderDescIdAsc(teamId);
        List<Payment> payments = paymentRepository.findByTeamIdOrderByCreatedAtDesc(teamId);
        String latestPayStatus = payments.isEmpty() ? reg.getStatus() : payments.get(0).getStatus();

        List<PaymentRecordDto> paymentDtos = payments.stream()
                .map(p -> new PaymentRecordDto(
                        p.getId(), p.getRazorpayOrderId(), p.getRazorpayPaymentId(), p.getAmountPaise(),
                        (int) (p.getAmountPaise() / 100), p.getCurrency(), p.getStatus(), p.getPaymentMethod(),
                        p.getFailureReason(), p.getReceiptNumber(), p.getVerifiedAt(), p.getCreatedAt(),
                        team.getTeamCode(), team.getTeamName()))
                .toList();

        List<TimelineEventDto> timeline = timelineRepository.findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(event.getId())
                .stream()
                .map(tl -> new TimelineEventDto(tl.getId(), tl.getTitle(), tl.getPhaseLabel(),
                        tl.getDescription(), tl.getStartsAt(), tl.getEndsAt(), tl.getLocation(),
                        tl.getDisplayOrder(), tl.getIsPublished()))
                .toList();

        List<AnnouncementDto> announcements = announcementRepository.findByEventIdAndIsPublishedTrueOrderByPublishedAtDescCreatedAtDesc(event.getId())
                .stream()
                .map(a -> new AnnouncementDto(a.getId(), a.getTitle(), a.getMessage(), a.getPriority(),
                        a.getTargetAudience(), a.getIsPublished(), a.getScheduledPublishAt(), a.getPublishedAt()))
                .toList();

        List<CertificateDto> certs = certificateRepository.findByTeamId(teamId).stream()
                .map(c -> new CertificateDto(c.getId(), c.getParticipant().getId(), c.getParticipant().getFullName(),
                        c.getCertificateCode(), c.getCertificateType(), c.getIssuedAt(), c.getDownloadCount()))
                .toList();

        String qrBase64 = pdfService.generateQrBase64("ITINF:" + team.getTeamCode() + ":" + team.getQrToken());

        return new ParticipantDashboardDto(
                publicCmsService.toEventSummary(event),
                publicCmsService.toEventSettings(settings),
                toTeamResponse(team, reg, participants, latestPayStatus),
                qrBase64,
                paymentDtos,
                timeline,
                announcements,
                certs
        );
    }

    @Transactional
    public ParticipantDashboardDto updatePermittedDetails(Long teamId, UpdateParticipantDetailsRequest req) {
        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"));
        EventSettings settings = settingsRepository.findByEventId(team.getEvent().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event settings missing"));

        if (!Boolean.TRUE.equals(settings.getAllowParticipantEdits())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Editing team details is currently locked by the organizers.");
        }

        if (req.problemStatementId() != null) {
            ProblemStatement ps = problemStatementRepository.findById(req.problemStatementId())
                    .filter(p -> p.getEvent().getId().equals(team.getEvent().getId()))
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid problem statement"));
            team.setProblemStatement(ps);
            teamRepository.save(team);
        }

        for (MemberUpdateInput input : req.members()) {
            Participant p = participantRepository.findById(input.participantId())
                    .filter(part -> part.getTeam().getId().equals(teamId))
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid participant ID"));
            p.setFullName(htmlSanitizer.stripAllHtml(input.fullName()));
            p.setCollege(htmlSanitizer.stripAllHtml(input.college()));
            p.setDepartment(htmlSanitizer.stripAllHtml(input.department()));
            p.setYearOfStudy(htmlSanitizer.stripAllHtml(input.yearOfStudy()));
            participantRepository.save(p);
            if (Boolean.TRUE.equals(p.getIsLeader())) {
                team.setLeaderName(p.getFullName());
                teamRepository.save(team);
            }
        }

        return getParticipantDashboard(teamId);
    }

    public TeamRegistrationResponse toTeamResponse(Team team, Registration reg, List<Participant> participants, String paymentStatus) {
        List<ParticipantDto> pDtos = participants.stream()
                .map(p -> new ParticipantDto(p.getId(), p.getFullName(), p.getEmail(), p.getMobile(),
                        p.getCollege(), p.getDepartment(), p.getYearOfStudy(), p.getIsLeader(),
                        p.getCheckedIn(), p.getCheckedInAt()))
                .toList();
        return new TeamRegistrationResponse(
                team.getId(),
                team.getTeamCode(),
                team.getTeamName(),
                reg.getRegistrationNumber(),
                team.getRegistrationStatus(),
                paymentStatus,
                team.getTeamSize(),
                reg.getCalculatedAmountPaise(),
                (int) (reg.getCalculatedAmountPaise() / 100),
                reg.getCurrency(),
                team.getTrack() != null ? team.getTrack().getName() : "Open",
                team.getProblemStatement() != null ? team.getProblemStatement().getCode() : null,
                team.getProblemStatement() != null ? team.getProblemStatement().getTitle() : null,
                team.getQrToken(),
                pDtos,
                team.getCreatedAt()
        );
    }

    private String generateUniqueTeamCode(String prefix) {
        String cleanPrefix = (prefix == null || prefix.isBlank()) ? "ITI27" : prefix.trim().toUpperCase();
        for (int attempt = 0; attempt < 20; attempt++) {
            String suffix = String.format("%04d", new Random().nextInt(10000));
            String candidate = cleanPrefix + "-" + suffix;
            if (teamRepository.findByTeamCodeIgnoreCase(candidate).isEmpty()) {
                return candidate;
            }
        }
        return cleanPrefix + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }
}
