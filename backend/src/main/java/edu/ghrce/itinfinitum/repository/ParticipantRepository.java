package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Participant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ParticipantRepository extends JpaRepository<Participant, Long> {
    List<Participant> findByTeamIdOrderByIsLeaderDescIdAsc(Long teamId);
    long countByEventId(Long eventId);

    @Query("SELECT CASE WHEN COUNT(p) > 0 THEN true ELSE false END FROM Participant p " +
           "WHERE p.event.id = :eventId AND LOWER(p.email) = LOWER(:email) " +
           "AND p.team.registrationStatus <> 'CANCELLED'")
    boolean existsActiveEmailInEvent(@Param("eventId") Long eventId, @Param("email") String email);

    @Query("SELECT CASE WHEN COUNT(p) > 0 THEN true ELSE false END FROM Participant p " +
           "WHERE p.event.id = :eventId AND p.mobile = :mobile " +
           "AND p.team.registrationStatus <> 'CANCELLED'")
    boolean existsActiveMobileInEvent(@Param("eventId") Long eventId, @Param("mobile") String mobile);

    @Query("SELECT p.college, COUNT(p) FROM Participant p WHERE p.event.id = :eventId GROUP BY p.college ORDER BY COUNT(p) DESC")
    List<Object[]> countByCollege(@Param("eventId") Long eventId);
}
