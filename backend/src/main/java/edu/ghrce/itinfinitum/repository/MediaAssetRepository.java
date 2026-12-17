package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.MediaAsset;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MediaAssetRepository extends JpaRepository<MediaAsset, Long> {
    List<MediaAsset> findByEventIdOrderByCreatedAtDesc(Long eventId);
    List<MediaAsset> findAllByOrderByCreatedAtDesc();
    Optional<MediaAsset> findByStoredFilename(String storedFilename);
}
