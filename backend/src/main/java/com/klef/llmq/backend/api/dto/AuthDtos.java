package com.klef.llmq.backend.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(@Email @NotBlank String email, @NotBlank @Size(min = 8, max = 128) String password) {}
    public record UserResponse(UUID id, String email, String role) {}
    public record AuthResponse(String accessToken, UserResponse user) {}
    public record MessageResponse(String message) {}
}
