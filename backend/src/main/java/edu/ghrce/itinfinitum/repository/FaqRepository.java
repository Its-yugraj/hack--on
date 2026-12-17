package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Faq;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FaqRepository extends JpaRepository<Faq, Long> {
    List<Faq> findByEventIdOrderByDisplayOrderAsc(Long eventId);
    List<Faq> findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(Long eventId);
}
