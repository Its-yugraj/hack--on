package edu.ghrce.itinfinitum.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import java.util.List;

public class AuthDtos {
    public record AdminLoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record ParticipantLoginRequest(
            @NotBlank String teamCode,
            @NotBlank @Email String leaderEmail,
            @NotBlank String accessCode
    ) {}

    public record AuthResponse(
            String token,
            String principalType,
            String identifier,
            String displayName,
            String roleKey,
            List<String> permissions
    ) {}
}
