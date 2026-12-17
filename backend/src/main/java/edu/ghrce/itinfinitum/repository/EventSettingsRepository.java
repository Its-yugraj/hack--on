package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.EventSettings;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface EventSettingsRepository extends JpaRepository<EventSettings, Long> {
    Optional<EventSettings> findByEventId(Long eventId);
}
