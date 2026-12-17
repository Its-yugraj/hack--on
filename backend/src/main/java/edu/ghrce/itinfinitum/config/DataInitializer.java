package edu.ghrce.itinfinitum.config;

import edu.ghrce.itinfinitum.entity.AdminRole;
import edu.ghrce.itinfinitum.entity.CmsVersion;
import edu.ghrce.itinfinitum.entity.Event;
import edu.ghrce.itinfinitum.entity.User;
import edu.ghrce.itinfinitum.repository.AdminRoleRepository;
import edu.ghrce.itinfinitum.repository.CmsVersionRepository;
import edu.ghrce.itinfinitum.repository.EventRepository;
import edu.ghrce.itinfinitum.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final AdminRoleRepository roleRepository;
    private final EventRepository eventRepository;
    private final CmsVersionRepository cmsVersionRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${DEFAULT_ADMIN_EMAIL:superadmin@itinfinitum.in}")
    private String defaultAdminEmail;

    @Value("${DEFAULT_ADMIN_PASSWORD:Infinitum@2027!ChangeMe}")
    private String defaultAdminPassword;

    public DataInitializer(
            UserRepository userRepository,
            AdminRoleRepository roleRepository,
            EventRepository eventRepository,
            CmsVersionRepository cmsVersionRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.eventRepository = eventRepository;
        this.cmsVersionRepository = cmsVersionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() == 0) {
            seedAdminUser(defaultAdminEmail, "Commander Stark (Super Admin)", "SUPER_ADMIN", defaultAdminPassword);
            seedAdminUser("registrations@itinfinitum.in", "Aarav Deshmukh (Registration Manager)", "REGISTRATION_MANAGER", defaultAdminPassword);
            seedAdminUser("finance@itinfinitum.in", "Riya Joshi (Finance Manager)", "FINANCE_MANAGER", defaultAdminPassword);
            seedAdminUser("coordinator@itinfinitum.in", "Ananya Kulkarni (Event Coordinator)", "EVENT_COORDINATOR", defaultAdminPassword);
            seedAdminUser("viewer@itinfinitum.in", "Faculty Observer (Viewer)", "VIEWER", defaultAdminPassword);
        }

        List<Event> events = eventRepository.findAll();
        for (Event event : events) {
            if (cmsVersionRepository.findTopByEventIdOrderByVersionNumberDesc(event.getId()).isEmpty()) {
                CmsVersion initial = new CmsVersion();
                initial.setEvent(event);
                initial.setVersionNumber(1L);
                initial.setSnapshotJson("{\"eventName\":\"" + event.getName() + "\",\"note\":\"Initial seeded baseline\"}");
                initial.setChangeSummary("Initial seeded baseline for " + event.getName());
                initial.setCreatedBy("system@itinfinitum.in");
                cmsVersionRepository.save(initial);
            }
        }
    }

    private void seedAdminUser(String email, String fullName, String roleKey, String rawPassword) {
        AdminRole role = roleRepository.findByRoleKey(roleKey).orElse(null);
        if (role == null || userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        User user = new User();
        user.setEmail(email);
        user.setFullName(fullName);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setActive(true);
        userRepository.save(user);
    }
}
