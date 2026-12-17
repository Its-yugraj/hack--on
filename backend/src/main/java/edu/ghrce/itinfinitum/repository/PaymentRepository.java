package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByRazorpayOrderId(String razorpayOrderId);
    List<Payment> findByTeamIdOrderByCreatedAtDesc(Long teamId);
    List<Payment> findByEventIdOrderByCreatedAtDesc(Long eventId);
    long countByEventIdAndStatus(Long eventId, String status);

    @Query("SELECT COALESCE(SUM(p.amountPaise), 0) FROM Payment p WHERE p.event.id = :eventId AND p.status = 'CAPTURED'")
    Long sumCapturedRevenuePaise(@Param("eventId") Long eventId);
}
