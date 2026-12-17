package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Track;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TrackRepository extends JpaRepository<Track, Long> {
    List<Track> findByEventIdOrderByDisplayOrderAsc(Long eventId);
    List<Track> findByEventIdAndIsPublishedTrueOrderByDisplayOrderAsc(Long eventId);
}
