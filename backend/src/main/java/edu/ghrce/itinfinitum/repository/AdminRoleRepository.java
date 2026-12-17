package edu.ghrce.itinfinitum.repository;

import edu.ghrce.itinfinitum.entity.AdminRole;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AdminRoleRepository extends JpaRepository<AdminRole, Long> {
    Optional<AdminRole> findByRoleKey(String roleKey);
}
