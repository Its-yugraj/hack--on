package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.ProblemStatement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProblemStatementRepository extends JpaRepository<ProblemStatement, Long> {
    List<ProblemStatement> findByEventIdOrderByDisplayOrderAsc(Long eventId);
    List<ProblemStatement> findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(Long eventId);
}
