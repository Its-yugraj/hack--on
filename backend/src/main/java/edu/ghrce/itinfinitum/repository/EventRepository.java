package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long> {
    Optional<Event> findBySlug(String slug);
    Optional<Event> findFirstByIsDefaultTrue();
    List<Event> findAllByOrderByEditionYearDesc();
}
