package edu.ghrce.itinfinitum.security;

import java.util.List;

public record AuthPrincipal(
        String principalType, // ADMIN or PARTICIPANT
        Long id,              // userId or teamId
        String identifier,    // email or teamCode
        String displayName,
        String roleKey,       // SUPER_ADMIN, etc. or PARTICIPANT
        List<String> permissions
) {}
