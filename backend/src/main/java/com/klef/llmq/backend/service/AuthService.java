package com.klef.llmq.backend.service;

import com.klef.llmq.backend.api.dto.AuthDtos.AuthResponse;
import com.klef.llmq.backend.api.dto.AuthDtos.LoginRequest;
import com.klef.llmq.backend.api.dto.AuthDtos.UserResponse;
import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.domain.RefreshToken;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.AuditLogRepository;
import com.klef.llmq.backend.repository.RefreshTokenRepository;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.security.JwtService;
import com.mongodb.MongoException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.Locale;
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
    private final RefreshTokenRotationService refreshRotation;
    private final long refreshDays;
    private final String dummyPasswordHash;

    public AuthService(UserRepository users, RefreshTokenRepository refreshTokens, AuditLogRepository auditLogs,
                       PasswordEncoder passwordEncoder, JwtService jwtService, LoginThrottleService throttle,
                       RefreshTokenRotationService refreshRotation,
                       @Value("${app.security.refresh-token-days}") long refreshDays) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.auditLogs = auditLogs;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.throttle = throttle;
        this.refreshRotation = refreshRotation;
        this.refreshDays = refreshDays;
        this.dummyPasswordHash = passwordEncoder.encode("not-a-real-user-password");
    }

    public AuthResult login(LoginRequest req, String ip, String ua) {
        Instant now = Instant.now();
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        throttle.check(email, ip, now);
        User user = users.findByNormalizedEmail(email).orElse(null);
        boolean active = user != null && user.getStatus() == UserStatus.ACTIVE;
        String passwordHash = active ? user.getPasswordHash() : dummyPasswordHash;
        boolean passwordMatches = passwordEncoder.matches(req.password(), passwordHash);
        if (!active || !passwordMatches) {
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
        for (int attempt = 0; ; attempt++) {
            try {
                return refreshRotation.rotate(rawRefresh, ip, ua);
            } catch (RuntimeException e) {
                if (!hasTransientTransactionError(e) || attempt >= 4) throw e;
                try {
                    Thread.sleep(10L << attempt);
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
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

    private static boolean hasTransientTransactionError(Throwable error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof MongoException mongoException
                    && mongoException.hasErrorLabel("TransientTransactionError")) {
                return true;
            }
        }
        return false;
    }

    public record AuthResult(AuthResponse response, String refreshToken, Instant refreshExpiresAt) {}
}
