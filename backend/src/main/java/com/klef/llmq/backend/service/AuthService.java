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
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final AuditLogRepository auditLogs;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginThrottleService throttle;
    private final long refreshDays;

    public AuthService(UserRepository users, RefreshTokenRepository refreshTokens, AuditLogRepository auditLogs,
                       PasswordEncoder passwordEncoder, JwtService jwtService, LoginThrottleService throttle,
                       @Value("${app.security.refresh-token-days}") long refreshDays) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.auditLogs = auditLogs;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.throttle = throttle;
        this.refreshDays = refreshDays;
    }

    public AuthResult login(LoginRequest req, String ip, String ua) {
        Instant now = Instant.now();
        String email = req.email().trim().toLowerCase();
        throttle.check(email, ip, now);
        User user = users.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || user.getStatus() != UserStatus.ACTIVE || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throttle.onFailure(email, ip, now);
            String actor = user == null ? null : user.getId();
            audit(actor, "AUTH_LOGIN_FAILED", "user", actor, ip, ua, Map.of("reason", "invalid_credentials"), now);
            throw new BadCredentialsException("Invalid credentials");
        }
        throttle.onSuccess(email, ip);
        user.setLastLoginAt(now);
        users.save(user);
        String access = jwtService.createAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        String rawRefresh = newRefreshRaw();
        String familyId = UUID.randomUUID().toString();
        RefreshToken rt = new RefreshToken(RefreshToken.newId(), user.getId(), hash(rawRefresh), familyId, now.plus(refreshDays, ChronoUnit.DAYS), null, now);
        refreshTokens.save(rt);
        audit(user.getId(), "AUTH_LOGIN_SUCCESS", "user", user.getId(), ip, ua, Map.of(), now);
        return new AuthResult(new AuthResponse(access, new UserResponse(user.getId(), user.getEmail(), user.getRole().name())), rawRefresh, rt.getExpiresAt());
    }

    public AuthResult refresh(String rawRefresh, String ip, String ua) {
        Instant now = Instant.now();
        if (rawRefresh == null || rawRefresh.isBlank()) throw new BadCredentialsException("Invalid refresh token");
        RefreshToken existing = refreshTokens.findByTokenHash(hash(rawRefresh))
            .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));
        if (existing.getRevokedAt() != null) {
            revokeFamily(existing.getFamilyId(), now);
            audit(existing.getUserId(), "AUTH_REFRESH_REUSE_DETECTED", "refresh_token_family", existing.getFamilyId(), ip, ua, Map.of(), now);
            throw new BadCredentialsException("Invalid refresh token");
        }
        if (!existing.getExpiresAt().isAfter(now)) {
            throw new BadCredentialsException("Invalid refresh token");
        }
        User user = users.findById(existing.getUserId())
            .filter(u -> u.getStatus() == UserStatus.ACTIVE)
            .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));
        existing.revoke(now);
        refreshTokens.save(existing);
        String access = jwtService.createAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        String nextRaw = newRefreshRaw();
        RefreshToken next = new RefreshToken(RefreshToken.newId(), user.getId(), hash(nextRaw), existing.getFamilyId(), now.plus(refreshDays, ChronoUnit.DAYS), existing.getId(), now);
        refreshTokens.save(next);
        audit(user.getId(), "AUTH_REFRESH_ROTATED", "refresh_token", existing.getId(), ip, ua, Map.of(), now);
        return new AuthResult(new AuthResponse(access, new UserResponse(user.getId(), user.getEmail(), user.getRole().name())), nextRaw, next.getExpiresAt());
    }

    public void logout(String rawRefresh, String ip, String ua) {
        if (rawRefresh == null || rawRefresh.isBlank()) return;
        Instant now = Instant.now();
        refreshTokens.findByTokenHash(hash(rawRefresh)).ifPresent(t -> {
            if (t.getRevokedAt() == null) {
                t.revoke(now);
                refreshTokens.save(t);
                audit(t.getUserId(), "AUTH_LOGOUT", "refresh_token", t.getId(), ip, ua, Map.of(), now);
            }
        });
    }

    private void revokeFamily(String familyId, Instant now) {
        if (familyId == null) return;
        for (RefreshToken t : refreshTokens.findByFamilyId(familyId)) {
            if (t.getRevokedAt() == null) {
                t.revoke(now);
                refreshTokens.save(t);
            }
        }
    }

    private void audit(String actorId, String action, String entity, String entityId, String ip, String ua, Map<String, Object> details, Instant at) {
        auditLogs.save(new AuditLog(AuditLog.newId(), actorId, action, entity, entityId, ip, ua, details, at));
    }

    private static String newRefreshRaw() { return UUID.randomUUID() + "." + UUID.randomUUID(); }

    static String hash(String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public record AuthResult(AuthResponse response, String refreshToken, Instant refreshExpiresAt) {}
}
