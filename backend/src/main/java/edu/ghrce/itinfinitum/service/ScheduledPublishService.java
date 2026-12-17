package edu.ghrce.itinfinitum.service;

import edu.ghrce.itinfinitum.entity.Announcement;
import edu.ghrce.itinfinitum.entity.CmsSection;
import edu.ghrce.itinfinitum.entity.Event;
import edu.ghrce.itinfinitum.repository.AnnouncementRepository;
import edu.ghrce.itinfinitum.repository.CmsSectionRepository;
import edu.ghrce.itinfinitum.repository.EventRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ScheduledPublishService {

    private final CmsSectionRepository sectionRepository;
    private final AnnouncementRepository announcementRepository;
    private final EventRepository eventRepository;
    private final AdminCmsService adminCmsService;

    public ScheduledPublishService(
            CmsSectionRepository sectionRepository,
            AnnouncementRepository announcementRepository,
            EventRepository eventRepository,
            AdminCmsService adminCmsService) {
        this.sectionRepository = sectionRepository;
        this.announcementRepository = announcementRepository;
        this.eventRepository = eventRepository;
        this.adminCmsService = adminCmsService;
    }

    @Scheduled(fixedDelay = 30000)
    @Transactional
    public void processScheduledPublications() {
        LocalDateTime now = LocalDateTime.now();
        Set<Event> updatedEvents = new HashSet<>();

        List<CmsSection> dueSections = sectionRepository.findByWorkflowStatusAndScheduledPublishAtBefore("SCHEDULED", now);
        for (CmsSection sec : dueSections) {
            sec.setPublishedContent(sec.getDraftContent());
            sec.setWorkflowStatus("PUBLISHED");
            sec.setScheduledPublishAt(null);
            sectionRepository.save(sec);
            updatedEvents.add(sec.getEvent());
        }

        List<Announcement> dueAnnouncements = announcementRepository.findByIsPublishedFalseAndScheduledPublishAtBefore(now);
        for (Announcement ann : dueAnnouncements) {
            ann.setIsPublished(true);
            ann.setPublishedAt(now);
            announcementRepository.save(ann);
            updatedEvents.add(ann.getEvent());
        }

        for (Event ev : updatedEvents) {
            ev.setCmsVersion(ev.getCmsVersion() + 1);
            ev.setPublishedAt(now);
            eventRepository.save(ev);
            adminCmsService.evictAndBroadcast(ev, "Scheduled publish executed");
        }
    }
}
