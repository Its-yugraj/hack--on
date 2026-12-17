package edu.ghrce.itinfinitum.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ghrce.itinfinitum.config.CacheConfig;
import edu.ghrce.itinfinitum.dto.CmsDtos.*;
import edu.ghrce.itinfinitum.entity.*;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class PublicCmsService {

    private final EventRepository eventRepository;
    private final EventSettingsRepository settingsRepository;
    private final CmsSectionRepository sectionRepository;
    private final TrackRepository trackRepository;
    private final ProblemStatementRepository problemStatementRepository;
    private final TimelineEventRepository timelineRepository;
    private final PrizeRepository prizeRepository;
    private final SponsorRepository sponsorRepository;
    private final FaqRepository faqRepository;
    private final AnnouncementRepository announcementRepository;
    private final TeamRepository teamRepository;
    private final ParticipantRepository participantRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.razorpay.key-id:rzp_test_infinitum2027}")
    private String razorpayKeyId;

    @Value("${app.razorpay.mock-mode:true}")
    private boolean razorpayMockMode;

    public PublicCmsService(
            EventRepository eventRepository,
            EventSettingsRepository settingsRepository,
            CmsSectionRepository sectionRepository,
            TrackRepository trackRepository,
            ProblemStatementRepository problemStatementRepository,
            TimelineEventRepository timelineRepository,
            PrizeRepository prizeRepository,
            SponsorRepository sponsorRepository,
            FaqRepository faqRepository,
            AnnouncementRepository announcementRepository,
            TeamRepository teamRepository,
            ParticipantRepository participantRepository,
            ObjectMapper objectMapper) {
        this.eventRepository = eventRepository;
        this.settingsRepository = settingsRepository;
        this.sectionRepository = sectionRepository;
        this.trackRepository = trackRepository;
        this.problemStatementRepository = problemStatementRepository;
        this.timelineRepository = timelineRepository;
        this.prizeRepository = prizeRepository;
        this.sponsorRepository = sponsorRepository;
        this.faqRepository = faqRepository;
        this.announcementRepository = announcementRepository;
        this.teamRepository = teamRepository;
        this.participantRepository = participantRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<EventSummaryDto> listPublishedEvents() {
        return eventRepository.findAllByOrderByEditionYearDesc().stream()
                .filter(e -> !"ARCHIVED".equalsIgnoreCase(e.getStatus()))
                .map(this::toEventSummary)
                .toList();
    }

    @Cacheable(value = CacheConfig.PUBLIC_BOOTSTRAP_CACHE, key = "#slug != null && !#slug.isBlank() ? #slug : 'DEFAULT'", condition = "!#preview")
    @Transactional(readOnly = true)
    public PublicBootstrapDto getBootstrap(String slug, boolean preview) {
        Event event = resolveEvent(slug);
        EventSettings settings = settingsRepository.findByEventId(event.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event settings missing"));

        List<CmsSection> rawSections = sectionRepository.findByEventIdOrderByDisplayOrderAsc(event.getId());
        Map<String, CmsSectionDto> sectionMap = new LinkedHashMap<>();
        List<CmsSectionDto> orderedSections = new ArrayList<>();

        for (CmsSection sec : rawSections) {
            if (!preview && !Boolean.TRUE.equals(sec.getIsEnabled())) {
                continue;
            }
            String jsonToUse = preview
                    ? sec.getDraftContent()
                    : (sec.getPublishedContent() != null ? sec.getPublishedContent() : sec.getDraftContent());

            Object parsedContent = parseJsonSafe(jsonToUse);
            Object parsedDraft = preview ? parseJsonSafe(sec.getDraftContent()) : null;

            CmsSectionDto dto = new CmsSectionDto(
                    sec.getId(),
                    sec.getSectionKey(),
                    sec.getTitle(),
                    sec.getDisplayOrder(),
                    sec.getIsEnabled(),
                    parsedContent,
                    parsedDraft,
                    sec.getWorkflowStatus(),
                    sec.getScheduledPublishAt(),
                    sec.getUpdatedBy(),
                    sec.getUpdatedAt()
            );
            sectionMap.put(sec.getSectionKey(), dto);
            orderedSections.add(dto);
        }

        List<TrackDto> tracks = (preview
                ? trackRepository.findByEventIdOrderByDisplayOrderAsc(event.getId())
                : trackRepository.findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(event.getId()))
                .stream()
                .map(t -> new TrackDto(t.getId(), t.getName(), t.getSlug(), t.getIcon(),
                        t.getShortDescription(), t.getDetailedDescription(), t.getColorAccent(),
                        t.getDisplayOrder(), t.getIsPublished()))
                .toList();

        List<ProblemStatementDto> problems = (preview
                ? problemStatementRepository.findByEventIdOrderByDisplayOrderAsc(event.getId())
                : problemStatementRepository.findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(event.getId()))
                .stream()
                .map(p -> new ProblemStatementDto(
                        p.getId(),
                        p.getTrack() != null ? p.getTrack().getId() : null,
                        p.getTrack() != null ? p.getTrack().getName() : "General",
                        p.getCode(), p.getTitle(), p.getDescription(), p.getDifficulty(),
                        p.getDeliverables(), p.getIsPublished(), p.getDisplayOrder()))
                .toList();

        List<TimelineEventDto> timeline = (preview
                ? timelineRepository.findByEventIdOrderByDisplayOrderAsc(event.getId())
                : timelineRepository.findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(event.getId()))
                .stream()
                .map(tl -> new TimelineEventDto(tl.getId(), tl.getTitle(), tl.getPhaseLabel(),
                        tl.getDescription(), tl.getStartsAt(), tl.getEndsAt(), tl.getLocation(),
                        tl.getDisplayOrder(), tl.getIsPublished()))
                .toList();

        List<PrizeDto> prizes = (preview
                ? prizeRepository.findByEventIdOrderByRankOrderAsc(event.getId())
                : prizeRepository.findByEventIdAndIsPublishedTrueOrderByRankOrderAsc(event.getId()))
                .stream()
                .map(pr -> new PrizeDto(pr.getId(), pr.getTitle(), pr.getRankOrder(),
                        pr.getAmountDisplay(), pr.getAmountValue(), pr.getCategory(),
                        pr.getDescription(), pr.getPerks(), pr.getIsPublished()))
                .toList();

        List<SponsorDto> sponsors = (preview
                ? sponsorRepository.findByEventIdOrderByDisplayOrderAsc(event.getId())
                : sponsorRepository.findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(event.getId()))
                .stream()
                .map(sp -> new SponsorDto(sp.getId(), sp.getName(), sp.getTier(), sp.getLogoUrl(),
                        sp.getWebsiteUrl(), sp.getBenefits(), sp.getDisplayOrder(), sp.getIsPublished()))
                .toList();

        List<FaqDto> faqs = (preview
                ? faqRepository.findByEventIdOrderByDisplayOrderAsc(event.getId())
                : faqRepository.findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(event.getId()))
                .stream()
                .map(f -> new FaqDto(f.getId(), f.getQuestion(), f.getAnswer(), f.getCategory(),
                        f.getDisplayOrder(), f.getIsPublished()))
                .toList();

        List<AnnouncementDto> announcements = (preview
                ? announcementRepository.findByEventIdOrderByCreatedAtDesc(event.getId())
                : announcementRepository.findByEventIdAndIsPublishedTrueOrderByPublishedAtDescCreatedAtDesc(event.getId()))
                .stream()
                .map(a -> new AnnouncementDto(a.getId(), a.getTitle(), a.getMessage(), a.getPriority(),
                        a.getTargetAudience(), a.getIsPublished(), a.getScheduledPublishAt(), a.getPublishedAt()))
                .toList();

        List<LeaderboardEntryDto> leaderboard = Boolean.TRUE.equals(settings.getLeaderboardEnabled())
                ? buildLeaderboard(event.getId())
                : List.of();

        long registeredTeams = teamRepository.countByEventId(event.getId());
        long confirmedTeams = teamRepository.countByEventIdAndRegistrationStatusIn(
                event.getId(), List.of("CONFIRMED", "CHECKED_IN"));
        long totalParticipants = participantRepository.countByEventId(event.getId());

        return new PublicBootstrapDto(
                toEventSummary(event),
                toEventSettings(settings),
                registeredTeams,
                confirmedTeams,
                totalParticipants,
                sectionMap,
                orderedSections,
                tracks,
                problems,
                timeline,
                prizes,
                sponsors,
                faqs,
                announcements,
                leaderboard,
                preview,
                razorpayKeyId,
                razorpayMockMode || Boolean.TRUE.equals(settings.getRazorpayTestMode())
        );
    }

    public List<LeaderboardEntryDto> buildLeaderboard(Long eventId) {
        List<Team> teams = teamRepository.findLeaderboardTeams(eventId);
        List<LeaderboardEntryDto> entries = new ArrayList<>();
        int rank = 1;
        for (Team t : teams) {
            entries.add(new LeaderboardEntryDto(
                    t.getRankPosition() != null ? t.getRankPosition() : rank,
                    t.getTeamCode(),
                    t.getTeamName(),
                    t.getTrack() != null ? t.getTrack().getName() : "Open",
                    t.getScore() != null ? t.getScore() : 0.0,
                    Boolean.TRUE.equals(t.getCheckedIn())
            ));
            rank++;
        }
        return entries;
    }

    public Event resolveEvent(String slug) {
        if (slug != null && !slug.isBlank()) {
            return eventRepository.findBySlug(slug)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event edition not found: " + slug));
        }
        return eventRepository.findFirstByIsDefaultTrue()
                .orElseGet(() -> eventRepository.findAllByOrderByEditionYearDesc().stream().findFirst()
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No hackathon event configured")));
    }

    public EventSummaryDto toEventSummary(Event e) {
        return new EventSummaryDto(
                e.getId(), e.getSlug(), e.getEditionYear(), e.getName(), e.getTagline(),
                e.getDescription(), e.getEventStartAt(), e.getEventEndAt(), e.getCountdownAt(),
                e.getVenue(), e.getLocation(), e.getTotalPrizePool(), e.getStatus(),
                e.getIsDefault(), e.getCmsVersion(), e.getPublishedAt()
        );
    }

    public EventSettingsDto toEventSettings(EventSettings s) {
        return new EventSettingsDto(
                s.getFeePerParticipant(), s.getCurrency(), s.getMinTeamSize(), s.getMaxTeamSize(),
                s.getMaxTeamsCapacity(), s.getRegistrationOpen(), s.getRegistrationStartAt(),
                s.getRegistrationEndAt(), s.getRequireProblemStatement(), s.getAllowParticipantEdits(),
                s.getCertificatesEnabled(), s.getLeaderboardEnabled(), s.getCheckInEnabled(),
                s.getRazorpayTestMode(), s.getTeamIdPrefix()
        );
    }

    private Object parseJsonSafe(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            return Map.of("raw", json);
        }
    }
}
