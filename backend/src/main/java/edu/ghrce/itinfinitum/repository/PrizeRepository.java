package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Prize;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PrizeRepository extends JpaRepository<Prize, Long> {
    List<Prize> findByEventIdOrderByRankOrderAsc(Long eventId);
    List<Prize> findByEventIdAndIsPublishedTrueOrderByRankOrderAsc(Long eventId);
}
