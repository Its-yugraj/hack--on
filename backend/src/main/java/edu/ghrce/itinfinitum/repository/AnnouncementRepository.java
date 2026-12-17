package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    List<Announcement> findByEventIdOrderByCreatedAtDesc(Long eventId);
    List<Announcement> findByEventIdAndIsPublishedTrueOrderByPublishedAtDescCreatedAtDesc(Long eventId);
    List<Announcement> findByIsPublishedFalseAndScheduledPublishAtBefore(LocalDateTime time);
}
