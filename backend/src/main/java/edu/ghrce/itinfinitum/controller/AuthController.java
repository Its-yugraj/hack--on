package edu.ghrce.itinfinitum.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.ghrce.itinfinitum.dto.AuthDtos.*;
import edu.ghrce.itinfinitum.entity.Team;
import edu.ghrce.itinfinitum.entity.User;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.TeamRepository;
import edu.ghrce.itinfinitum.repository.UserRepository;
import edu.ghrce.itinfinitum.security.AuthPrincipal;
import edu.ghrce.itinfinitum.security.JwtService;
import edu.ghrce.itinfinitum.service.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final TeamRepository teamRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public AuthController(
            UserRepository userRepository,
            TeamRepository teamRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuditService auditService,
            ObjectMapper objectMapper) {
        this.userRepository = userRepository;
        this.teamRepository = teamRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/admin/login")
    public AuthResponse adminLogin(@Valid @RequestBody AdminLoginRequest req, HttpServletRequest http) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid admin credentials."));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "This admin account is disabled.");
        }
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid admin credentials.");
        }

        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        List<String> perms = parsePerms(user.getRole().getPermissionsJson());
        String token = jwtService.generateAdminToken(
                user.getId(), user.getEmail(), user.getFullName(), user.getRole().getRoleKey(), perms);

        auditService.log(null, "ADMIN_LOGIN", "USER", user.getEmail(), null, http.getRemoteAddr());

        return new AuthResponse(token, "ADMIN", user.getEmail(), user.getFullName(), user.getRole().getRoleKey(), perms);
    }

    @PostMapping("/participant/login")
    public AuthResponse participantLogin(@Valid @RequestBody ParticipantLoginRequest req) {
        Team team = teamRepository.findByTeamCodeIgnoreCase(req.teamCode().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid Team ID, email, or access code."));

        if (!team.getLeaderEmail().equalsIgnoreCase(req.leaderEmail().trim())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid Team ID, email, or access code.");
        }
        if (!passwordEncoder.matches(req.accessCode(), team.getAccessCodeHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid Team ID, email, or access code.");
        }

        String token = jwtService.generateParticipantToken(
                team.getId(), team.getTeamCode(), team.getLeaderEmail(), team.getTeamName());

        return new AuthResponse(token, "PARTICIPANT", team.getTeamCode(), team.getTeamName(),
                "PARTICIPANT", List.of("PARTICIPANT_SELF"));
    }

    @GetMapping("/me")
    public AuthPrincipal me(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof AuthPrincipal principal)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Not authenticated");
        }
        return principal;
    }

    private List<String> parsePerms(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of();
        }
    }
}
