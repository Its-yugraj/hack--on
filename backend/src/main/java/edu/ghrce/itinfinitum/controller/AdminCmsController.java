package edu.ghrce.itinfinitum.controller;

import edu.ghrce.itinfinitum.dto.AdminDtos.CmsVersionDto;
import edu.ghrce.itinfinitum.dto.AdminDtos.MediaAssetDto;
import edu.ghrce.itinfinitum.dto.CmsDtos.*;
import edu.ghrce.itinfinitum.security.AuthPrincipal;
import edu.ghrce.itinfinitum.service.AdminCmsService;
import edu.ghrce.itinfinitum.service.PublicCmsService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminCmsController {

    private final AdminCmsService adminCmsService;
    private final PublicCmsService publicCmsService;

    public AdminCmsController(AdminCmsService adminCmsService, PublicCmsService publicCmsService) {
        this.adminCmsService = adminCmsService;
        this.publicCmsService = publicCmsService;
    }

    @GetMapping("/events")
    public List<EventSummaryDto> listEvents() {
        return adminCmsService.listAllEvents();
    }

    @GetMapping("/events/{slug}/preview")
    public PublicBootstrapDto getEventPreview(@PathVariable String slug) {
        return publicCmsService.getBootstrap(slug, true);
    }

    @PostMapping("/events")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public EventSummaryDto createEvent(@Valid @RequestBody CreateEventRequest req, Authentication auth, HttpServletRequest http) {
        return adminCmsService.createEvent(req, actorEmail(auth), http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public EventSummaryDto updateEvent(
            @PathVariable Long eventId,
            @Valid @RequestBody UpdateEventRequest req,
            Authentication auth,
            HttpServletRequest http) {
        return adminCmsService.updateEvent(eventId, req, actorEmail(auth), http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/settings")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR', 'REGISTRATION_MANAGER')")
    public EventSettingsDto updateSettings(
            @PathVariable Long eventId,
            @RequestBody EventSettingsDto req,
            Authentication auth,
            HttpServletRequest http) {
        return adminCmsService.updateSettings(eventId, req, actorEmail(auth), http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/cms/sections/{sectionKey}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public CmsSectionDto updateSection(
            @PathVariable Long eventId,
            @PathVariable String sectionKey,
            @Valid @RequestBody UpdateSectionRequest req,
            Authentication auth,
            HttpServletRequest http) {
        return adminCmsService.updateSection(eventId, sectionKey, req, actorEmail(auth), http.getRemoteAddr());
    }

    @PostMapping("/events/{eventId}/cms/publish-all")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public Map<String, Object> publishAll(
            @PathVariable Long eventId,
            @RequestBody(required = false) Map<String, String> body,
            Authentication auth,
            HttpServletRequest http) {
        String summary = body != null ? body.get("summary") : null;
        return adminCmsService.publishAllDrafts(eventId, summary, actorEmail(auth), http.getRemoteAddr());
    }

    @GetMapping("/events/{eventId}/cms/versions")
    public List<CmsVersionDto> listVersions(@PathVariable Long eventId) {
        return adminCmsService.getVersionHistory(eventId);
    }

    @PostMapping("/events/{eventId}/cms/rollback/{versionNumber}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public EventSummaryDto rollback(
            @PathVariable Long eventId,
            @PathVariable Long versionNumber,
            Authentication auth,
            HttpServletRequest http) {
        return adminCmsService.rollbackToVersion(eventId, versionNumber, actorEmail(auth), http.getRemoteAddr());
    }

    // --- Tracks ---
    @PostMapping("/events/{eventId}/tracks")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public TrackDto createTrack(@PathVariable Long eventId, @RequestBody TrackDto dto, HttpServletRequest http) {
        return adminCmsService.saveTrack(eventId, null, dto, http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/tracks/{trackId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public TrackDto updateTrack(@PathVariable Long eventId, @PathVariable Long trackId, @RequestBody TrackDto dto, HttpServletRequest http) {
        return adminCmsService.saveTrack(eventId, trackId, dto, http.getRemoteAddr());
    }

    @DeleteMapping("/events/{eventId}/tracks/{trackId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public void deleteTrack(@PathVariable Long eventId, @PathVariable Long trackId, HttpServletRequest http) {
        adminCmsService.deleteTrack(eventId, trackId, http.getRemoteAddr());
    }

    // --- Problem Statements ---
    @PostMapping("/events/{eventId}/problems")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public ProblemStatementDto createProblem(@PathVariable Long eventId, @RequestBody ProblemStatementDto dto, HttpServletRequest http) {
        return adminCmsService.saveProblemStatement(eventId, null, dto, http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/problems/{psId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public ProblemStatementDto updateProblem(@PathVariable Long eventId, @PathVariable Long psId, @RequestBody ProblemStatementDto dto, HttpServletRequest http) {
        return adminCmsService.saveProblemStatement(eventId, psId, dto, http.getRemoteAddr());
    }

    @DeleteMapping("/events/{eventId}/problems/{psId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public void deleteProblem(@PathVariable Long eventId, @PathVariable Long psId, HttpServletRequest http) {
        adminCmsService.deleteProblemStatement(eventId, psId, http.getRemoteAddr());
    }

    // --- Timeline ---
    @PostMapping("/events/{eventId}/timeline")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public TimelineEventDto createTimeline(@PathVariable Long eventId, @RequestBody TimelineEventDto dto, HttpServletRequest http) {
        return adminCmsService.saveTimelineEvent(eventId, null, dto, http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/timeline/{tlId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public TimelineEventDto updateTimeline(@PathVariable Long eventId, @PathVariable Long tlId, @RequestBody TimelineEventDto dto, HttpServletRequest http) {
        return adminCmsService.saveTimelineEvent(eventId, tlId, dto, http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/timeline/reorder")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public List<TimelineEventDto> reorderTimeline(@PathVariable Long eventId, @Valid @RequestBody ReorderRequest req, HttpServletRequest http) {
        return adminCmsService.reorderTimeline(eventId, req.orderedIds(), http.getRemoteAddr());
    }

    @DeleteMapping("/events/{eventId}/timeline/{tlId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public void deleteTimeline(@PathVariable Long eventId, @PathVariable Long tlId, HttpServletRequest http) {
        adminCmsService.deleteTimelineEvent(eventId, tlId, http.getRemoteAddr());
    }

    // --- Prizes ---
    @PostMapping("/events/{eventId}/prizes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public PrizeDto createPrize(@PathVariable Long eventId, @RequestBody PrizeDto dto, HttpServletRequest http) {
        return adminCmsService.savePrize(eventId, null, dto, http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/prizes/{prizeId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public PrizeDto updatePrize(@PathVariable Long eventId, @PathVariable Long prizeId, @RequestBody PrizeDto dto, HttpServletRequest http) {
        return adminCmsService.savePrize(eventId, prizeId, dto, http.getRemoteAddr());
    }

    @DeleteMapping("/events/{eventId}/prizes/{prizeId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public void deletePrize(@PathVariable Long eventId, @PathVariable Long prizeId, HttpServletRequest http) {
        adminCmsService.deletePrize(eventId, prizeId, http.getRemoteAddr());
    }

    // --- Sponsors ---
    @PostMapping("/events/{eventId}/sponsors")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public SponsorDto createSponsor(@PathVariable Long eventId, @RequestBody SponsorDto dto, HttpServletRequest http) {
        return adminCmsService.saveSponsor(eventId, null, dto, http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/sponsors/{sponsorId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public SponsorDto updateSponsor(@PathVariable Long eventId, @PathVariable Long sponsorId, @RequestBody SponsorDto dto, HttpServletRequest http) {
        return adminCmsService.saveSponsor(eventId, sponsorId, dto, http.getRemoteAddr());
    }

    @DeleteMapping("/events/{eventId}/sponsors/{sponsorId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public void deleteSponsor(@PathVariable Long eventId, @PathVariable Long sponsorId, HttpServletRequest http) {
        adminCmsService.deleteSponsor(eventId, sponsorId, http.getRemoteAddr());
    }

    // --- FAQs ---
    @PostMapping("/events/{eventId}/faqs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public FaqDto createFaq(@PathVariable Long eventId, @RequestBody FaqDto dto, HttpServletRequest http) {
        return adminCmsService.saveFaq(eventId, null, dto, http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/faqs/{faqId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public FaqDto updateFaq(@PathVariable Long eventId, @PathVariable Long faqId, @RequestBody FaqDto dto, HttpServletRequest http) {
        return adminCmsService.saveFaq(eventId, faqId, dto, http.getRemoteAddr());
    }

    @DeleteMapping("/events/{eventId}/faqs/{faqId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public void deleteFaq(@PathVariable Long eventId, @PathVariable Long faqId, HttpServletRequest http) {
        adminCmsService.deleteFaq(eventId, faqId, http.getRemoteAddr());
    }

    // --- Announcements ---
    @PostMapping("/events/{eventId}/announcements")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public AnnouncementDto createAnnouncement(@PathVariable Long eventId, @RequestBody AnnouncementDto dto, Authentication auth, HttpServletRequest http) {
        return adminCmsService.saveAnnouncement(eventId, null, dto, actorEmail(auth), http.getRemoteAddr());
    }

    @PutMapping("/events/{eventId}/announcements/{annId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public AnnouncementDto updateAnnouncement(@PathVariable Long eventId, @PathVariable Long annId, @RequestBody AnnouncementDto dto, Authentication auth, HttpServletRequest http) {
        return adminCmsService.saveAnnouncement(eventId, annId, dto, actorEmail(auth), http.getRemoteAddr());
    }

    @DeleteMapping("/events/{eventId}/announcements/{annId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public void deleteAnnouncement(@PathVariable Long eventId, @PathVariable Long annId, HttpServletRequest http) {
        adminCmsService.deleteAnnouncement(eventId, annId, http.getRemoteAddr());
    }

    // --- Media ---
    @PostMapping(value = "/media/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'EVENT_COORDINATOR')")
    public MediaAssetDto uploadMedia(
            @RequestParam(required = false) Long eventId,
            @RequestParam(defaultValue = "GENERAL") String category,
            @RequestPart("file") MultipartFile file,
            Authentication auth,
            HttpServletRequest http) {
        return adminCmsService.uploadMedia(eventId, file, category, actorEmail(auth), http.getRemoteAddr());
    }

    @GetMapping("/media")
    public List<MediaAssetDto> listMedia(@RequestParam(required = false) Long eventId) {
        return adminCmsService.listMedia(eventId);
    }

    private String actorEmail(Authentication auth) {
        return (auth != null && auth.getPrincipal() instanceof AuthPrincipal p) ? p.identifier() : "admin@itinfinitum.in";
    }
}
