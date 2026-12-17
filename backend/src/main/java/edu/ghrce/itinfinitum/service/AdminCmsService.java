package edu.ghrce.itinfinitum.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ghrce.itinfinitum.config.CacheConfig;
import edu.ghrce.itinfinitum.dto.AdminDtos.CmsVersionDto;
import edu.ghrce.itinfinitum.dto.AdminDtos.MediaAssetDto;
import edu.ghrce.itinfinitum.dto.CmsDtos.*;
import edu.ghrce.itinfinitum.entity.*;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.*;
import edu.ghrce.itinfinitum.security.HtmlSanitizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.CacheManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class AdminCmsService {

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"
    );

    private final EventRepository eventRepository;
    private final EventSettingsRepository settingsRepository;
    private final CmsSectionRepository sectionRepository;
    private final CmsVersionRepository versionRepository;
    private final TrackRepository trackRepository;
    private final ProblemStatementRepository problemStatementRepository;
    private final TimelineEventRepository timelineRepository;
    private final PrizeRepository prizeRepository;
    private final SponsorRepository sponsorRepository;
    private final FaqRepository faqRepository;
    private final AnnouncementRepository announcementRepository;
    private final MediaAssetRepository mediaRepository;
    private final CacheManager cacheManager;
    private final SseBroadcastService sseBroadcastService;
    private final AuditService auditService;
    private final HtmlSanitizer htmlSanitizer;
    private final ObjectMapper objectMapper;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    public AdminCmsService(
            EventRepository eventRepository,
            EventSettingsRepository settingsRepository,
            CmsSectionRepository sectionRepository,
            CmsVersionRepository versionRepository,
            TrackRepository trackRepository,
            ProblemStatementRepository problemStatementRepository,
            TimelineEventRepository timelineRepository,
            PrizeRepository prizeRepository,
            SponsorRepository sponsorRepository,
            FaqRepository faqRepository,
            AnnouncementRepository announcementRepository,
            MediaAssetRepository mediaRepository,
            CacheManager cacheManager,
            SseBroadcastService sseBroadcastService,
            AuditService auditService,
            HtmlSanitizer htmlSanitizer,
            ObjectMapper objectMapper) {
        this.eventRepository = eventRepository;
        this.settingsRepository = settingsRepository;
        this.sectionRepository = sectionRepository;
        this.versionRepository = versionRepository;
        this.trackRepository = trackRepository;
        this.problemStatementRepository = problemStatementRepository;
        this.timelineRepository = timelineRepository;
        this.prizeRepository = prizeRepository;
        this.sponsorRepository = sponsorRepository;
        this.faqRepository = faqRepository;
        this.announcementRepository = announcementRepository;
        this.mediaRepository = mediaRepository;
        this.cacheManager = cacheManager;
        this.sseBroadcastService = sseBroadcastService;
        this.auditService = auditService;
        this.htmlSanitizer = htmlSanitizer;
        this.objectMapper = objectMapper;
    }

    public void evictAndBroadcast(Event event, String reason) {
        var cache = cacheManager.getCache(CacheConfig.PUBLIC_BOOTSTRAP_CACHE);
        if (cache != null) {
            cache.clear();
        }
        sseBroadcastService.broadcastUpdate(event.getSlug(), event.getCmsVersion(), reason);
    }

    @Transactional(readOnly = true)
    public List<EventSummaryDto> listAllEvents() {
        return eventRepository.findAllByOrderByEditionYearDesc().stream()
                .map(e -> new EventSummaryDto(
                        e.getId(), e.getSlug(), e.getEditionYear(), e.getName(), e.getTagline(),
                        e.getDescription(), e.getEventStartAt(), e.getEventEndAt(), e.getCountdownAt(),
                        e.getVenue(), e.getLocation(), e.getTotalPrizePool(), e.getStatus(),
                        e.getIsDefault(), e.getCmsVersion(), e.getPublishedAt()))
                .toList();
    }

    @Transactional
    public EventSummaryDto createEvent(CreateEventRequest req, String actorEmail, String ip) {
        if (eventRepository.findBySlug(req.slug()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "An event with slug '" + req.slug() + "' already exists.");
        }
        Event event = new Event();
        event.setSlug(req.slug().trim().toLowerCase());
        event.setEditionYear(req.editionYear());
        event.setName(htmlSanitizer.stripAllHtml(req.name()));
        event.setTagline(htmlSanitizer.stripAllHtml(req.tagline()));
        event.setDescription(htmlSanitizer.stripAllHtml(req.description()));
        event.setEventStartAt(req.eventStartAt());
        event.setEventEndAt(req.eventEndAt());
        event.setCountdownAt(req.countdownAt());
        event.setVenue(htmlSanitizer.stripAllHtml(req.venue()));
        event.setLocation(htmlSanitizer.stripAllHtml(req.location()));
        event.setTotalPrizePool(htmlSanitizer.stripAllHtml(req.totalPrizePool()));
        event.setStatus("DRAFT");
        event.setIsDefault(false);
        final Event savedEvent = eventRepository.save(event);

        EventSettings settings = new EventSettings();
        settings.setEvent(savedEvent);
        settings.setTeamIdPrefix("ITI" + (req.editionYear() % 100));
        settingsRepository.save(settings);

        if (Boolean.TRUE.equals(req.cloneFromDefault())) {
            eventRepository.findFirstByIsDefaultTrue().ifPresent(source -> cloneSectionsAndTemplates(source, savedEvent, actorEmail));
        }

        auditService.log(savedEvent.getId(), "CREATE_EVENT", "EVENT", String.valueOf(savedEvent.getId()), req, ip);
        evictAndBroadcast(savedEvent, "Event created");
        return toSummary(savedEvent);
    }

    private void cloneSectionsAndTemplates(Event source, Event target, String actorEmail) {
        for (CmsSection sec : sectionRepository.findByEventIdOrderByDisplayOrderAsc(source.getId())) {
            CmsSection copy = new CmsSection();
            copy.setEvent(target);
            copy.setSectionKey(sec.getSectionKey());
            copy.setTitle(sec.getTitle());
            copy.setDisplayOrder(sec.getDisplayOrder());
            copy.setIsEnabled(sec.getIsEnabled());
            copy.setDraftContent(sec.getDraftContent());
            copy.setPublishedContent(sec.getPublishedContent());
            copy.setWorkflowStatus("DRAFT");
            copy.setUpdatedBy(actorEmail);
            sectionRepository.save(copy);
        }
        for (Track t : trackRepository.findByEventIdOrderByDisplayOrderAsc(source.getId())) {
            Track copy = new Track();
            copy.setEvent(target);
            copy.setName(t.getName());
            copy.setSlug(t.getSlug());
            copy.setIcon(t.getIcon());
            copy.setShortDescription(t.getShortDescription());
            copy.setDetailedDescription(t.getDetailedDescription());
            copy.setColorAccent(t.getColorAccent());
            copy.setDisplayOrder(t.getDisplayOrder());
            copy.setIsPublished(t.getIsPublished());
            trackRepository.save(copy);
        }
    }

    @Transactional
    public EventSummaryDto updateEvent(Long eventId, UpdateEventRequest req, String actorEmail, String ip) {
        Event event = getEvent(eventId);
        event.setName(htmlSanitizer.stripAllHtml(req.name()));
        event.setTagline(htmlSanitizer.stripAllHtml(req.tagline()));
        event.setDescription(htmlSanitizer.stripAllHtml(req.description()));
        event.setEventStartAt(req.eventStartAt());
        event.setEventEndAt(req.eventEndAt());
        event.setCountdownAt(req.countdownAt());
        event.setVenue(htmlSanitizer.stripAllHtml(req.venue()));
        event.setLocation(htmlSanitizer.stripAllHtml(req.location()));
        event.setTotalPrizePool(htmlSanitizer.stripAllHtml(req.totalPrizePool()));
        if (req.status() != null) {
            event.setStatus(req.status());
            if ("PUBLISHED".equalsIgnoreCase(req.status()) && event.getPublishedAt() == null) {
                event.setPublishedAt(LocalDateTime.now());
            }
        }
        if (Boolean.TRUE.equals(req.isDefault())) {
            Long currentEventId = event.getId();
            eventRepository.findAll().forEach(e -> {
                if (!e.getId().equals(currentEventId) && Boolean.TRUE.equals(e.getIsDefault())) {
                    e.setIsDefault(false);
                    eventRepository.save(e);
                }
            });
            event.setIsDefault(true);
        }
        event.setCmsVersion(event.getCmsVersion() + 1);
        event = eventRepository.save(event);

        createVersionSnapshot(event, "Updated event metadata & configuration", actorEmail);
        auditService.log(event.getId(), "UPDATE_EVENT", "EVENT", String.valueOf(event.getId()), req, ip);
        evictAndBroadcast(event, "Event metadata updated");
        return toSummary(event);
    }

    @Transactional
    public EventSettingsDto updateSettings(Long eventId, EventSettingsDto req, String actorEmail, String ip) {
        Event event = getEvent(eventId);
        EventSettings s = settingsRepository.findByEventId(eventId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Settings not found"));

        if (req.minTeamSize() != null && req.maxTeamSize() != null && req.minTeamSize() > req.maxTeamSize()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Minimum team size cannot exceed maximum team size.");
        }
        if (req.feePerParticipant() != null) s.setFeePerParticipant(Math.max(0, req.feePerParticipant()));
        if (req.currency() != null) s.setCurrency(req.currency());
        if (req.minTeamSize() != null) s.setMinTeamSize(Math.max(1, req.minTeamSize()));
        if (req.maxTeamSize() != null) s.setMaxTeamSize(Math.max(1, req.maxTeamSize()));
        if (req.maxTeamsCapacity() != null) s.setMaxTeamsCapacity(Math.max(1, req.maxTeamsCapacity()));
        if (req.registrationOpen() != null) s.setRegistrationOpen(req.registrationOpen());
        s.setRegistrationStartAt(req.registrationStartAt());
        s.setRegistrationEndAt(req.registrationEndAt());
        if (req.requireProblemStatement() != null) s.setRequireProblemStatement(req.requireProblemStatement());
        if (req.allowParticipantEdits() != null) s.setAllowParticipantEdits(req.allowParticipantEdits());
        if (req.certificatesEnabled() != null) s.setCertificatesEnabled(req.certificatesEnabled());
        if (req.leaderboardEnabled() != null) s.setLeaderboardEnabled(req.leaderboardEnabled());
        if (req.checkInEnabled() != null) s.setCheckInEnabled(req.checkInEnabled());
        if (req.razorpayTestMode() != null) s.setRazorpayTestMode(req.razorpayTestMode());
        if (req.teamIdPrefix() != null && !req.teamIdPrefix().isBlank()) {
            s.setTeamIdPrefix(req.teamIdPrefix().trim().toUpperCase());
        }
        s = settingsRepository.save(s);

        event.setCmsVersion(event.getCmsVersion() + 1);
        eventRepository.save(event);
        createVersionSnapshot(event, "Updated registration & platform settings", actorEmail);
        auditService.log(eventId, "UPDATE_SETTINGS", "EVENT_SETTINGS", String.valueOf(s.getId()), req, ip);
        evictAndBroadcast(event, "Settings updated");
        return toSettingsDto(s);
    }

    @Transactional
    public CmsSectionDto updateSection(Long eventId, String sectionKey, UpdateSectionRequest req, String actorEmail, String ip) {
        Event event = getEvent(eventId);
        CmsSection section = sectionRepository.findByEventIdAndSectionKey(eventId, sectionKey)
                .orElseGet(() -> {
                    CmsSection created = new CmsSection();
                    created.setEvent(event);
                    created.setSectionKey(sectionKey);
                    return created;
                });

        Map<String, Object> sanitizedMap = sanitizeContentMap(req.draftContent());
        String serializedJson;
        try {
            serializedJson = objectMapper.writeValueAsString(sanitizedMap);
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid section JSON content");
        }

        section.setTitle(htmlSanitizer.stripAllHtml(req.title()));
        section.setDisplayOrder(req.displayOrder());
        section.setIsEnabled(req.isEnabled());
        section.setDraftContent(serializedJson);
        section.setUpdatedBy(actorEmail);

        if (Boolean.TRUE.equals(req.publishNow())) {
            section.setPublishedContent(serializedJson);
            section.setWorkflowStatus("PUBLISHED");
            section.setScheduledPublishAt(null);
        } else if (req.scheduledPublishAt() != null) {
            section.setWorkflowStatus("SCHEDULED");
            section.setScheduledPublishAt(req.scheduledPublishAt());
        } else {
            section.setWorkflowStatus("DRAFT");
        }

        section = sectionRepository.save(section);

        if (Boolean.TRUE.equals(req.publishNow())) {
            event.setCmsVersion(event.getCmsVersion() + 1);
            event.setPublishedAt(LocalDateTime.now());
            eventRepository.save(event);
            createVersionSnapshot(event, "Published section '" + sectionKey + "'", actorEmail);
            evictAndBroadcast(event, "Section published: " + sectionKey);
        }

        auditService.log(eventId, Boolean.TRUE.equals(req.publishNow()) ? "PUBLISH_SECTION" : "SAVE_DRAFT_SECTION",
                "CMS_SECTION", sectionKey, Map.of("title", req.title(), "enabled", req.isEnabled()), ip);

        return new CmsSectionDto(
                section.getId(), section.getSectionKey(), section.getTitle(), section.getDisplayOrder(),
                section.getIsEnabled(), parseJsonMap(section.getPublishedContent()), sanitizedMap,
                section.getWorkflowStatus(), section.getScheduledPublishAt(), section.getUpdatedBy(), section.getUpdatedAt()
        );
    }

    @Transactional
    public Map<String, Object> publishAllDrafts(Long eventId, String summary, String actorEmail, String ip) {
        Event event = getEvent(eventId);
        List<CmsSection> sections = sectionRepository.findByEventIdOrderByDisplayOrderAsc(eventId);
        int publishedCount = 0;
        for (CmsSection sec : sections) {
            if (!"PUBLISHED".equals(sec.getWorkflowStatus()) || !Objects.equals(sec.getDraftContent(), sec.getPublishedContent())) {
                sec.setPublishedContent(sec.getDraftContent());
                sec.setWorkflowStatus("PUBLISHED");
                sec.setScheduledPublishAt(null);
                sec.setUpdatedBy(actorEmail);
                sectionRepository.save(sec);
                publishedCount++;
            }
        }
        event.setStatus("PUBLISHED");
        event.setPublishedAt(LocalDateTime.now());
        event.setCmsVersion(event.getCmsVersion() + 1);
        eventRepository.save(event);

        String changeNote = (summary != null && !summary.isBlank()) ? summary : "Published all CMS changes (" + publishedCount + " sections)";
        CmsVersion version = createVersionSnapshot(event, changeNote, actorEmail);
        auditService.log(eventId, "PUBLISH_ALL_CMS", "EVENT", String.valueOf(eventId), Map.of("version", version.getVersionNumber()), ip);
        evictAndBroadcast(event, "All CMS changes published");

        return Map.of("cmsVersion", event.getCmsVersion(), "versionNumber", version.getVersionNumber(), "publishedSections", publishedCount);
    }

    @Transactional(readOnly = true)
    public List<CmsVersionDto> getVersionHistory(Long eventId) {
        return versionRepository.findByEventIdOrderByVersionNumberDesc(eventId).stream()
                .map(v -> new CmsVersionDto(
                        v.getId(), v.getVersionNumber(), v.getChangeSummary(),
                        v.getCreatedBy(), v.getCreatedAt(), parseJsonMap(v.getSnapshotJson())))
                .toList();
    }

    @Transactional
    public EventSummaryDto rollbackToVersion(Long eventId, Long versionNumber, String actorEmail, String ip) {
        Event event = getEvent(eventId);
        CmsVersion targetVersion = versionRepository.findByEventIdAndVersionNumber(eventId, versionNumber)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CMS version not found: v" + versionNumber));

        Map<String, Object> snapshot = parseJsonMap(targetVersion.getSnapshotJson());
        if (snapshot.containsKey("event")) {
            @SuppressWarnings("unchecked")
            Map<String, Object> evMap = (Map<String, Object>) snapshot.get("event");
            if (evMap.get("name") != null) event.setName(String.valueOf(evMap.get("name")));
            if (evMap.get("tagline") != null) event.setTagline(String.valueOf(evMap.get("tagline")));
            if (evMap.get("description") != null) event.setDescription(String.valueOf(evMap.get("description")));
            if (evMap.get("totalPrizePool") != null) event.setTotalPrizePool(String.valueOf(evMap.get("totalPrizePool")));
            if (evMap.get("venue") != null) event.setVenue(String.valueOf(evMap.get("venue")));
            if (evMap.get("location") != null) event.setLocation(String.valueOf(evMap.get("location")));
        }

        if (snapshot.containsKey("sections")) {
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> secList = (List<Map<String, Object>>) snapshot.get("sections");
            for (Map<String, Object> secData : secList) {
                String key = String.valueOf(secData.get("sectionKey"));
                sectionRepository.findByEventIdAndSectionKey(eventId, key).ifPresent(sec -> {
                    try {
                        String contentJson = objectMapper.writeValueAsString(secData.get("content"));
                        sec.setDraftContent(contentJson);
                        sec.setPublishedContent(contentJson);
                        sec.setWorkflowStatus("PUBLISHED");
                        if (secData.get("isEnabled") instanceof Boolean b) sec.setIsEnabled(b);
                        if (secData.get("title") != null) sec.setTitle(String.valueOf(secData.get("title")));
                        sec.setUpdatedBy(actorEmail);
                        sectionRepository.save(sec);
                    } catch (Exception ignored) {}
                });
            }
        }

        event.setCmsVersion(event.getCmsVersion() + 1);
        event.setPublishedAt(LocalDateTime.now());
        event = eventRepository.save(event);

        createVersionSnapshot(event, "Rolled back to version v" + versionNumber, actorEmail);
        auditService.log(eventId, "ROLLBACK_CMS", "CMS_VERSION", String.valueOf(versionNumber), Map.of("restoredVersion", versionNumber), ip);
        evictAndBroadcast(event, "Rolled back to v" + versionNumber);
        return toSummary(event);
    }

    // --- Tracks CRUD ---
    @Transactional
    public TrackDto saveTrack(Long eventId, Long trackId, TrackDto dto, String ip) {
        Event event = getEvent(eventId);
        Track track = trackId != null
                ? trackRepository.findById(trackId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Track not found"))
                : new Track();
        track.setEvent(event);
        track.setName(htmlSanitizer.stripAllHtml(dto.name()));
        track.setSlug(dto.slug() != null && !dto.slug().isBlank() ? dto.slug().trim().toLowerCase() : dto.name().toLowerCase().replaceAll("[^a-z0-9]+", "-"));
        track.setIcon(dto.icon() != null ? dto.icon() : "Cpu");
        track.setShortDescription(htmlSanitizer.stripAllHtml(dto.shortDescription()));
        track.setDetailedDescription(htmlSanitizer.stripAllHtml(dto.detailedDescription()));
        track.setColorAccent(dto.colorAccent() != null ? dto.colorAccent() : "#E11D48");
        track.setDisplayOrder(dto.displayOrder() != null ? dto.displayOrder() : 0);
        track.setIsPublished(dto.isPublished() != null ? dto.isPublished() : true);
        track = trackRepository.save(track);
        bumpVersionAndSync(event, "Track updated: " + track.getName());
        auditService.log(eventId, trackId == null ? "CREATE_TRACK" : "UPDATE_TRACK", "TRACK", String.valueOf(track.getId()), dto, ip);
        return new TrackDto(track.getId(), track.getName(), track.getSlug(), track.getIcon(), track.getShortDescription(), track.getDetailedDescription(), track.getColorAccent(), track.getDisplayOrder(), track.getIsPublished());
    }

    @Transactional
    public void deleteTrack(Long eventId, Long trackId, String ip) {
        Event event = getEvent(eventId);
        trackRepository.deleteById(trackId);
        bumpVersionAndSync(event, "Track deleted");
        auditService.log(eventId, "DELETE_TRACK", "TRACK", String.valueOf(trackId), null, ip);
    }

    // --- Problem Statements CRUD ---
    @Transactional
    public ProblemStatementDto saveProblemStatement(Long eventId, Long psId, ProblemStatementDto dto, String ip) {
        Event event = getEvent(eventId);
        ProblemStatement ps = psId != null
                ? problemStatementRepository.findById(psId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Problem statement not found"))
                : new ProblemStatement();
        ps.setEvent(event);
        if (dto.trackId() != null) {
            ps.setTrack(trackRepository.findById(dto.trackId()).orElse(null));
        } else {
            ps.setTrack(null);
        }
        ps.setCode(htmlSanitizer.stripAllHtml(dto.code()).toUpperCase());
        ps.setTitle(htmlSanitizer.stripAllHtml(dto.title()));
        ps.setDescription(htmlSanitizer.stripAllHtml(dto.description()));
        ps.setDifficulty(dto.difficulty() != null ? dto.difficulty().toUpperCase() : "INTERMEDIATE");
        ps.setDeliverables(htmlSanitizer.stripAllHtml(dto.deliverables()));
        ps.setIsPublished(dto.isPublished() != null ? dto.isPublished() : true);
        ps.setDisplayOrder(dto.displayOrder() != null ? dto.displayOrder() : 0);
        ps = problemStatementRepository.save(ps);
        bumpVersionAndSync(event, "Problem statement updated: " + ps.getCode());
        auditService.log(eventId, psId == null ? "CREATE_PS" : "UPDATE_PS", "PROBLEM_STATEMENT", String.valueOf(ps.getId()), dto, ip);
        return new ProblemStatementDto(ps.getId(), ps.getTrack() != null ? ps.getTrack().getId() : null, ps.getTrack() != null ? ps.getTrack().getName() : "General", ps.getCode(), ps.getTitle(), ps.getDescription(), ps.getDifficulty(), ps.getDeliverables(), ps.getIsPublished(), ps.getDisplayOrder());
    }

    @Transactional
    public void deleteProblemStatement(Long eventId, Long psId, String ip) {
        Event event = getEvent(eventId);
        problemStatementRepository.deleteById(psId);
        bumpVersionAndSync(event, "Problem statement deleted");
        auditService.log(eventId, "DELETE_PS", "PROBLEM_STATEMENT", String.valueOf(psId), null, ip);
    }

    // --- Timeline CRUD & Drag-and-Drop Reorder ---
    @Transactional
    public TimelineEventDto saveTimelineEvent(Long eventId, Long tlId, TimelineEventDto dto, String ip) {
        Event event = getEvent(eventId);
        TimelineEvent tl = tlId != null
                ? timelineRepository.findById(tlId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Timeline item not found"))
                : new TimelineEvent();
        tl.setEvent(event);
        tl.setTitle(htmlSanitizer.stripAllHtml(dto.title()));
        tl.setPhaseLabel(htmlSanitizer.stripAllHtml(dto.phaseLabel()));
        tl.setDescription(htmlSanitizer.stripAllHtml(dto.description()));
        tl.setStartsAt(dto.startsAt());
        tl.setEndsAt(dto.endsAt());
        tl.setLocation(htmlSanitizer.stripAllHtml(dto.location()));
        tl.setDisplayOrder(dto.displayOrder() != null ? dto.displayOrder() : 0);
        tl.setIsPublished(dto.isPublished() != null ? dto.isPublished() : true);
        tl = timelineRepository.save(tl);
        bumpVersionAndSync(event, "Timeline updated");
        auditService.log(eventId, tlId == null ? "CREATE_TIMELINE" : "UPDATE_TIMELINE", "TIMELINE_EVENT", String.valueOf(tl.getId()), dto, ip);
        return new TimelineEventDto(tl.getId(), tl.getTitle(), tl.getPhaseLabel(), tl.getDescription(), tl.getStartsAt(), tl.getEndsAt(), tl.getLocation(), tl.getDisplayOrder(), tl.getIsPublished());
    }

    @Transactional
    public List<TimelineEventDto> reorderTimeline(Long eventId, List<Long> orderedIds, String ip) {
        Event event = getEvent(eventId);
        for (int i = 0; i < orderedIds.size(); i++) {
            Long id = orderedIds.get(i);
            int order = i + 1;
            timelineRepository.findById(id).ifPresent(tl -> {
                if (tl.getEvent().getId().equals(eventId)) {
                    tl.setDisplayOrder(order);
                    timelineRepository.save(tl);
                }
            });
        }
        bumpVersionAndSync(event, "Timeline reordered");
        auditService.log(eventId, "REORDER_TIMELINE", "TIMELINE_EVENT", eventId.toString(), orderedIds, ip);
        return timelineRepository.findByEventIdOrderByDisplayOrderAsc(eventId).stream()
                .map(tl -> new TimelineEventDto(tl.getId(), tl.getTitle(), tl.getPhaseLabel(), tl.getDescription(), tl.getStartsAt(), tl.getEndsAt(), tl.getLocation(), tl.getDisplayOrder(), tl.getIsPublished()))
                .toList();
    }

    @Transactional
    public void deleteTimelineEvent(Long eventId, Long tlId, String ip) {
        Event event = getEvent(eventId);
        timelineRepository.deleteById(tlId);
        bumpVersionAndSync(event, "Timeline item deleted");
        auditService.log(eventId, "DELETE_TIMELINE", "TIMELINE_EVENT", String.valueOf(tlId), null, ip);
    }

    // --- Prizes CRUD ---
    @Transactional
    public PrizeDto savePrize(Long eventId, Long prizeId, PrizeDto dto, String ip) {
        Event event = getEvent(eventId);
        Prize p = prizeId != null
                ? prizeRepository.findById(prizeId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Prize not found"))
                : new Prize();
        p.setEvent(event);
        p.setTitle(htmlSanitizer.stripAllHtml(dto.title()));
        p.setRankOrder(dto.rankOrder() != null ? dto.rankOrder() : 1);
        p.setAmountDisplay(htmlSanitizer.stripAllHtml(dto.amountDisplay()));
        p.setAmountValue(dto.amountValue() != null ? dto.amountValue() : 0);
        p.setCategory(dto.category() != null ? dto.category().toUpperCase() : "MAIN");
        p.setDescription(htmlSanitizer.stripAllHtml(dto.description()));
        p.setPerks(htmlSanitizer.stripAllHtml(dto.perks()));
        p.setIsPublished(dto.isPublished() != null ? dto.isPublished() : true);
        p = prizeRepository.save(p);
        bumpVersionAndSync(event, "Prizes updated");
        auditService.log(eventId, prizeId == null ? "CREATE_PRIZE" : "UPDATE_PRIZE", "PRIZE", String.valueOf(p.getId()), dto, ip);
        return new PrizeDto(p.getId(), p.getTitle(), p.getRankOrder(), p.getAmountDisplay(), p.getAmountValue(), p.getCategory(), p.getDescription(), p.getPerks(), p.getIsPublished());
    }

    @Transactional
    public void deletePrize(Long eventId, Long prizeId, String ip) {
        Event event = getEvent(eventId);
        prizeRepository.deleteById(prizeId);
        bumpVersionAndSync(event, "Prize deleted");
        auditService.log(eventId, "DELETE_PRIZE", "PRIZE", String.valueOf(prizeId), null, ip);
    }

    // --- Sponsors CRUD ---
    @Transactional
    public SponsorDto saveSponsor(Long eventId, Long sponsorId, SponsorDto dto, String ip) {
        Event event = getEvent(eventId);
        Sponsor s = sponsorId != null
                ? sponsorRepository.findById(sponsorId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sponsor not found"))
                : new Sponsor();
        s.setEvent(event);
        s.setName(htmlSanitizer.stripAllHtml(dto.name()));
        s.setTier(dto.tier() != null ? dto.tier().toUpperCase() : "GOLD");
        s.setLogoUrl(dto.logoUrl());
        s.setWebsiteUrl(dto.websiteUrl());
        s.setBenefits(htmlSanitizer.stripAllHtml(dto.benefits()));
        s.setDisplayOrder(dto.displayOrder() != null ? dto.displayOrder() : 0);
        s.setIsPublished(dto.isPublished() != null ? dto.isPublished() : true);
        s = sponsorRepository.save(s);
        bumpVersionAndSync(event, "Sponsors updated");
        auditService.log(eventId, sponsorId == null ? "CREATE_SPONSOR" : "UPDATE_SPONSOR", "SPONSOR", String.valueOf(s.getId()), dto, ip);
        return new SponsorDto(s.getId(), s.getName(), s.getTier(), s.getLogoUrl(), s.getWebsiteUrl(), s.getBenefits(), s.getDisplayOrder(), s.getIsPublished());
    }

    @Transactional
    public void deleteSponsor(Long eventId, Long sponsorId, String ip) {
        Event event = getEvent(eventId);
        sponsorRepository.deleteById(sponsorId);
        bumpVersionAndSync(event, "Sponsor deleted");
        auditService.log(eventId, "DELETE_SPONSOR", "SPONSOR", String.valueOf(sponsorId), null, ip);
    }

    // --- FAQs CRUD ---
    @Transactional
    public FaqDto saveFaq(Long eventId, Long faqId, FaqDto dto, String ip) {
        Event event = getEvent(eventId);
        Faq f = faqId != null
                ? faqRepository.findById(faqId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "FAQ not found"))
                : new Faq();
        f.setEvent(event);
        f.setQuestion(htmlSanitizer.stripAllHtml(dto.question()));
        f.setAnswer(htmlSanitizer.stripAllHtml(dto.answer()));
        f.setCategory(dto.category() != null ? htmlSanitizer.stripAllHtml(dto.category()) : "General");
        f.setDisplayOrder(dto.displayOrder() != null ? dto.displayOrder() : 0);
        f.setIsPublished(dto.isPublished() != null ? dto.isPublished() : true);
        f = faqRepository.save(f);
        bumpVersionAndSync(event, "FAQs updated");
        auditService.log(eventId, faqId == null ? "CREATE_FAQ" : "UPDATE_FAQ", "FAQ", String.valueOf(f.getId()), dto, ip);
        return new FaqDto(f.getId(), f.getQuestion(), f.getAnswer(), f.getCategory(), f.getDisplayOrder(), f.getIsPublished());
    }

    @Transactional
    public void deleteFaq(Long eventId, Long faqId, String ip) {
        Event event = getEvent(eventId);
        faqRepository.deleteById(faqId);
        bumpVersionAndSync(event, "FAQ deleted");
        auditService.log(eventId, "DELETE_FAQ", "FAQ", String.valueOf(faqId), null, ip);
    }

    // --- Announcements CRUD ---
    @Transactional
    public AnnouncementDto saveAnnouncement(Long eventId, Long annId, AnnouncementDto dto, String actorEmail, String ip) {
        Event event = getEvent(eventId);
        Announcement a = annId != null
                ? announcementRepository.findById(annId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Announcement not found"))
                : new Announcement();
        a.setEvent(event);
        a.setTitle(htmlSanitizer.stripAllHtml(dto.title()));
        a.setMessage(htmlSanitizer.stripAllHtml(dto.message()));
        a.setPriority(dto.priority() != null ? dto.priority().toUpperCase() : "INFO");
        a.setTargetAudience(dto.targetAudience() != null ? dto.targetAudience().toUpperCase() : "ALL");
        a.setScheduledPublishAt(dto.scheduledPublishAt());
        boolean published = dto.isPublished() != null ? dto.isPublished() : true;
        if (dto.scheduledPublishAt() != null && dto.scheduledPublishAt().isAfter(LocalDateTime.now())) {
            published = false;
        }
        a.setIsPublished(published);
        if (published && a.getPublishedAt() == null) {
            a.setPublishedAt(LocalDateTime.now());
        }
        a.setCreatedBy(actorEmail);
        a = announcementRepository.save(a);
        bumpVersionAndSync(event, "Announcement updated");
        auditService.log(eventId, annId == null ? "CREATE_ANNOUNCEMENT" : "UPDATE_ANNOUNCEMENT", "ANNOUNCEMENT", String.valueOf(a.getId()), dto, ip);
        return new AnnouncementDto(a.getId(), a.getTitle(), a.getMessage(), a.getPriority(), a.getTargetAudience(), a.getIsPublished(), a.getScheduledPublishAt(), a.getPublishedAt());
    }

    @Transactional
    public void deleteAnnouncement(Long eventId, Long annId, String ip) {
        Event event = getEvent(eventId);
        announcementRepository.deleteById(annId);
        bumpVersionAndSync(event, "Announcement deleted");
        auditService.log(eventId, "DELETE_ANNOUNCEMENT", "ANNOUNCEMENT", String.valueOf(annId), null, ip);
    }

    // --- Secure Media Upload ---
    @Transactional
    public MediaAssetDto uploadMedia(Long eventId, MultipartFile file, String category, String actorEmail, String ip) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No file uploaded.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported image type. Allowed: PNG, JPG, WEBP, GIF.");
        }
        String ext = switch (contentType.toLowerCase()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            default -> ".jpg";
        };
        String storedName = UUID.randomUUID() + ext;
        Path dirPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(dirPath);
            Path targetPath = dirPath.resolve(storedName).normalize();
            if (!targetPath.startsWith(dirPath)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file path.");
            }
            file.transferTo(targetPath.toFile());
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded file.");
        }

        Event event = eventId != null ? getEvent(eventId) : null;
        MediaAsset asset = new MediaAsset();
        asset.setEvent(event);
        asset.setOriginalFilename(htmlSanitizer.stripAllHtml(file.getOriginalFilename()));
        asset.setStoredFilename(storedName);
        asset.setContentType(contentType);
        asset.setSizeBytes(file.getSize());
        asset.setCategory(category != null ? category.toUpperCase() : "GENERAL");
        asset.setPublicUrl("/api/public/media/" + storedName);
        asset.setUploadedBy(actorEmail);
        asset = mediaRepository.save(asset);

        auditService.log(eventId, "UPLOAD_MEDIA", "MEDIA_ASSET", String.valueOf(asset.getId()),
                Map.of("filename", storedName, "size", file.getSize()), ip);

        return new MediaAssetDto(asset.getId(), asset.getOriginalFilename(), asset.getStoredFilename(),
                asset.getContentType(), asset.getSizeBytes(), asset.getCategory(), asset.getPublicUrl(),
                asset.getUploadedBy(), asset.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<MediaAssetDto> listMedia(Long eventId) {
        List<MediaAsset> list = eventId != null
                ? mediaRepository.findByEventIdOrderByCreatedAtDesc(eventId)
                : mediaRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(a -> new MediaAssetDto(
                a.getId(), a.getOriginalFilename(), a.getStoredFilename(), a.getContentType(),
                a.getSizeBytes(), a.getCategory(), a.getPublicUrl(), a.getUploadedBy(), a.getCreatedAt())).toList();
    }

    private void bumpVersionAndSync(Event event, String reason) {
        event.setCmsVersion(event.getCmsVersion() + 1);
        eventRepository.save(event);
        evictAndBroadcast(event, reason);
    }

    private CmsVersion createVersionSnapshot(Event event, String summary, String actorEmail) {
        long nextVersion = versionRepository.findTopByEventIdOrderByVersionNumberDesc(event.getId())
                .map(v -> v.getVersionNumber() + 1)
                .orElse(1L);

        List<Map<String, Object>> sectionSnapshots = new ArrayList<>();
        for (CmsSection sec : sectionRepository.findByEventIdOrderByDisplayOrderAsc(event.getId())) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("sectionKey", sec.getSectionKey());
            m.put("title", sec.getTitle());
            m.put("isEnabled", sec.getIsEnabled());
            m.put("content", parseJsonMap(sec.getPublishedContent() != null ? sec.getPublishedContent() : sec.getDraftContent()));
            sectionSnapshots.add(m);
        }

        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("event", Map.of(
                "name", event.getName(),
                "tagline", event.getTagline(),
                "description", event.getDescription(),
                "totalPrizePool", event.getTotalPrizePool(),
                "venue", event.getVenue(),
                "location", event.getLocation()
        ));
        snapshot.put("sections", sectionSnapshots);

        String json;
        try {
            json = objectMapper.writeValueAsString(snapshot);
        } catch (Exception e) {
            json = "{}";
        }

        CmsVersion version = new CmsVersion();
        version.setEvent(event);
        version.setVersionNumber(nextVersion);
        version.setSnapshotJson(json);
        version.setChangeSummary(summary);
        version.setCreatedBy(actorEmail);
        return versionRepository.save(version);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> sanitizeContentMap(Map<String, Object> input) {
        Map<String, Object> result = new LinkedHashMap<>();
        if (input == null) return result;
        for (Map.Entry<String, Object> entry : input.entrySet()) {
            String key = entry.getKey();
            Object val = entry.getValue();
            if (val instanceof String str) {
                result.put(key, key.toLowerCase().contains("html")
                        ? htmlSanitizer.sanitizeRichHtml(str)
                        : htmlSanitizer.stripAllHtml(str));
            } else if (val instanceof Map<?, ?> subMap) {
                result.put(key, sanitizeContentMap((Map<String, Object>) subMap));
            } else if (val instanceof List<?> list) {
                List<Object> sanitizedList = new ArrayList<>();
                for (Object item : list) {
                    if (item instanceof String s) sanitizedList.add(htmlSanitizer.stripAllHtml(s));
                    else if (item instanceof Map<?, ?> m) sanitizedList.add(sanitizeContentMap((Map<String, Object>) m));
                    else sanitizedList.add(item);
                }
                result.put(key, sanitizedList);
            } else {
                result.put(key, val);
            }
        }
        return result;
    }

    private Map<String, Object> parseJsonMap(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Map.of();
        }
    }

    private Event getEvent(Long eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Event not found: " + eventId));
    }

    private EventSummaryDto toSummary(Event e) {
        return new EventSummaryDto(
                e.getId(), e.getSlug(), e.getEditionYear(), e.getName(), e.getTagline(),
                e.getDescription(), e.getEventStartAt(), e.getEventEndAt(), e.getCountdownAt(),
                e.getVenue(), e.getLocation(), e.getTotalPrizePool(), e.getStatus(),
                e.getIsDefault(), e.getCmsVersion(), e.getPublishedAt()
        );
    }

    private EventSettingsDto toSettingsDto(EventSettings s) {
        return new EventSettingsDto(
                s.getFeePerParticipant(), s.getCurrency(), s.getMinTeamSize(), s.getMaxTeamSize(),
                s.getMaxTeamsCapacity(), s.getRegistrationOpen(), s.getRegistrationStartAt(),
                s.getRegistrationEndAt(), s.getRequireProblemStatement(), s.getAllowParticipantEdits(),
                s.getCertificatesEnabled(), s.getLeaderboardEnabled(), s.getCheckInEnabled(),
                s.getRazorpayTestMode(), s.getTeamIdPrefix()
        );
    }
}
