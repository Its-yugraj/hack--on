package edu.ghrce.itinfinitum.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ghrce.itinfinitum.entity.AuditLog;
import edu.ghrce.itinfinitum.repository.AuditLogRepository;
import edu.ghrce.itinfinitum.security.AuthPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public AuditService(AuditLogRepository auditLogRepository, ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    public void log(Long eventId, String action, String entityType, String entityId, Object details, String ipAddress) {
        String email = "system@itinfinitum.in";
        String role = "SYSTEM";
        Long userId = null;

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthPrincipal principal) {
            email = principal.identifier();
            role = principal.roleKey();
            userId = principal.id();
        }

        AuditLog log = new AuditLog();
        log.setEventId(eventId);
        log.setActorUserId(userId);
        log.setActorEmail(email);
        log.setActorRole(role);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setIpAddress(ipAddress);

        if (details != null) {
            try {
                log.setDetailsJson(details instanceof String s ? s : objectMapper.writeValueAsString(details));
            } catch (Exception e) {
                log.setDetailsJson(Map.of("raw", String.valueOf(details)).toString());
            }
        }
        auditLogRepository.save(log);
    }
}
