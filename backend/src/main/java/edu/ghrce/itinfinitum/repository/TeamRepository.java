package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Team;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface TeamRepository extends JpaRepository<Team, Long> {
    List<Team> findByEventIdOrderByCreatedAtDesc(Long eventId);
    Optional<Team> findByTeamCodeIgnoreCase(String teamCode);
    Optional<Team> findByQrToken(String qrToken);
    boolean existsByEventIdAndTeamNameIgnoreCase(Long eventId, String teamName);
    long countByEventIdAndRegistrationStatusIn(Long eventId, List<String> statuses);
    long countByEventId(Long eventId);

    @Query("SELECT t FROM Team t WHERE t.event.id = :eventId AND t.registrationStatus IN ('CONFIRMED', 'CHECKED_IN') ORDER BY t.score DESC, t.createdAt ASC")
    List<Team> findLeaderboardTeams(@Param("eventId") Long eventId);

    @Query("SELECT t.teamSize, COUNT(t) FROM Team t WHERE t.event.id = :eventId GROUP BY t.teamSize ORDER BY t.teamSize")
    List<Object[]> countByTeamSize(@Param("eventId") Long eventId);

    @Query("SELECT COALESCE(tr.name, 'Unassigned'), COUNT(t) FROM Team t LEFT JOIN t.track tr WHERE t.event.id = :eventId GROUP BY tr.name ORDER BY COUNT(t) DESC")
    List<Object[]> countByTrack(@Param("eventId") Long eventId);
}
