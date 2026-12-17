package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.PaymentWebhook;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PaymentWebhookRepository extends JpaRepository<PaymentWebhook, Long> {
    boolean existsByWebhookEventId(String webhookEventId);
    Optional<PaymentWebhook> findByWebhookEventId(String webhookEventId);
}
