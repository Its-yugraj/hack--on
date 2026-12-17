package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.CmsSection;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CmsSectionRepository extends JpaRepository<CmsSection, Long> {
    List<CmsSection> findByEventIdOrderByDisplayOrderAsc(Long eventId);
    Optional<CmsSection> findByEventIdAndSectionKey(Long eventId, String sectionKey);
    List<CmsSection> findByWorkflowStatusAndScheduledPublishAtBefore(String workflowStatus, LocalDateTime time);
}
