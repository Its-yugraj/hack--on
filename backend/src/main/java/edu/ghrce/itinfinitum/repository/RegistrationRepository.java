package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Registration;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {
    Optional<Registration> findByTeamId(Long teamId);
    List<Registration> findByEventIdOrderByCreatedAtDesc(Long eventId);
    long countByEventIdAndStatus(Long eventId, String status);
}
