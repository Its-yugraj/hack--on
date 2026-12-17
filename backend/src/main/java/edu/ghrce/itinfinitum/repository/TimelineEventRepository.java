package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.TimelineEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TimelineEventRepository extends JpaRepository<TimelineEvent, Long> {
    List<TimelineEvent> findByEventIdOrderByDisplayOrderAsc(Long eventId);
    List<TimelineEvent> findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(Long eventId);
}
