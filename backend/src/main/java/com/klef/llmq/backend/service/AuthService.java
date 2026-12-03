package com.klef.llmq.backend.service;

import com.klef.llmq.backend.api.dto.AuthDtos.AuthResponse;
import com.klef.llmq.backend.api.dto.AuthDtos.LoginRequest;
import com.klef.llmq.backend.api.dto.AuthDtos.UserResponse;
import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.domain.RefreshToken;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repo.AuditLogRepository;
import com.klef.llmq.backend.repo.RefreshTokenRepository;
import com.klef.llmq.backend.repo.UserRepository;
import com.klef.llmq.backend.security.JwtService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final AuditLogRepository auditLogs;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final long refreshDays;

    public AuthService(UserRepository users, RefreshTokenRepository refreshTokens, AuditLogRepository auditLogs,
                       PasswordEncoder passwordEncoder, JwtService jwtService,
                       @Value("${app.security.refresh-token-days}") long refreshDays) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.auditLogs = auditLogs;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshDays = refreshDays;
    }

    @Transactional
    public AuthResult login(LoginRequest req, String ip, String ua) {
        Instant now = Instant.now();
        User user = users.findByEmailIgnoreCase(req.email().trim())
            .filter(u -> u.getStatus() == UserStatus.ACTIVE)
            .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            audit(user.getId(), "AUTH_LOGIN_FAILED", "user", user.getId(), ip, ua, "{\"reason\":\"bad_password\"}", now);
            throw new BadCredentialsException("Invalid credentials");
        }
        user.setLastLoginAt(now);
        String access = jwtService.createAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        String rawRefresh = UUID.randomUUID() + "." + UUID.randomUUID();
        RefreshToken rt = new RefreshToken(UUID.randomUUID(), user, hash(rawRefresh), now.plus(refreshDays, ChronoUnit.DAYS), null, now);
        refreshTokens.save(rt);
        audit(user.getId(), "AUTH_LOGIN_SUCCESS", "user", user.getId(), ip, ua, "{}", now);
        return new AuthResult(new AuthResponse(access, new UserResponse(user.getId(), user.getEmail(), user.getRole().name())), rawRefresh, rt.getExpiresAt());
    }

    @Transactional
    public AuthResult refresh(String rawRefresh, String ip, String ua) {
        Instant now = Instant.now();
        if (rawRefresh == null || rawRefresh.isBlank()) throw new BadCredentialsException("Invalid refresh token");
        RefreshToken existing = refreshTokens.findByTokenHash(hash(rawRefresh))
            .filter(t -> t.isActive(now))
            .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));
        existing.revoke(now);
        User user = existing.getUser();
        String access = jwtService.createAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        String nextRaw = UUID.randomUUID() + "." + UUID.randomUUID();
        RefreshToken next = new RefreshToken(UUID.randomUUID(), user, hash(nextRaw), now.plus(refreshDays, ChronoUnit.DAYS), existing.getId(), now);
        refreshTokens.save(next);
        audit(user.getId(), "AUTH_REFRESH_ROTATED", "refresh_token", existing.getId(), ip, ua, "{}", now);
        return new AuthResult(new AuthResponse(access, new UserResponse(user.getId(), user.getEmail(), user.getRole().name())), nextRaw, next.getExpiresAt());
    }

    @Transactional
    public void logout(String rawRefresh, String ip, String ua) {
        if (rawRefresh == null || rawRefresh.isBlank()) return;
        Instant now = Instant.now();
        refreshTokens.findByTokenHash(hash(rawRefresh)).ifPresent(t -> {
            if (t.getRevokedAt() == null) {
                t.revoke(now);
                audit(t.getUser().getId(), "AUTH_LOGOUT", "refresh_token", t.getId(), ip, ua, "{}", now);
            }
        });
    }

    private void audit(UUID actorId, String action, String entity, UUID entityId, String ip, String ua, String details, Instant at) {
        auditLogs.save(new AuditLog(UUID.randomUUID(), actorId, action, entity, entityId, ip, ua, details, at));
    }

    private static String hash(String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public record AuthResult(AuthResponse response, String refreshToken, Instant refreshExpiresAt) {}
}
