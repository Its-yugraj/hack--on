package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.CmsVersion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CmsVersionRepository extends JpaRepository<CmsVersion, Long> {
    List<CmsVersion> findByEventIdOrderByVersionNumberDesc(Long eventId);
    Optional<CmsVersion> findByEventIdAndVersionNumber(Long eventId, Long versionNumber);
    Optional<CmsVersion> findTopByEventIdOrderByVersionNumberDesc(Long eventId);
}
