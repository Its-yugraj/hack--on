package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CertificateRepository extends JpaRepository<Certificate, Long> {
    List<Certificate> findByTeamId(Long teamId);
    Optional<Certificate> findByParticipantIdAndCertificateType(Long participantId, String certificateType);
    Optional<Certificate> findByCertificateCode(String certificateCode);
}
