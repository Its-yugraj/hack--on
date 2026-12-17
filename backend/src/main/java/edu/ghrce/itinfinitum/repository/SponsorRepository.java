package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Sponsor;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SponsorRepository extends JpaRepository<Sponsor, Long> {
    List<Sponsor> findByEventIdOrderByDisplayOrderAsc(Long eventId);
    List<Sponsor> findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(Long eventId);
}
