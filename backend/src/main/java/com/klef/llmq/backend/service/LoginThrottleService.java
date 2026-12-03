package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.repository.AuditLogRepository;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LoginThrottleService {
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private final AuditLogRepository auditLogs;
    private final int maxFailures;
    private final long windowSeconds;
    private final long lockSeconds;
    private final int maxEntries;
    private final long ttlSeconds;
    private final SecretKeySpec hmacKey;
    private final Map<String, Attempt> attempts = new HashMap<>();

    public LoginThrottleService(AuditLogRepository auditLogs,
                                @Value("${app.security.login.max-failures:5}") int maxFailures,
                                @Value("${app.security.login.window-seconds:300}") long windowSeconds,
                                @Value("${app.security.login.lock-seconds:900}") long lockSeconds,
                                @Value("${app.security.login.max-entries:10000}") int maxEntries,
                                @Value("${app.security.login.ttl-seconds:3600}") long ttlSeconds,
                                @Value("${app.security.login.hmac-secret}") String hmacSecret) {
        if (maxEntries < 1 || ttlSeconds < 1 || hmacSecret == null
                || hmacSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("Login throttle requires bounded capacity, positive TTL, and a 32-byte HMAC key");
        }
        this.auditLogs = auditLogs;
        this.maxFailures = maxFailures;
        this.windowSeconds = windowSeconds;
        this.lockSeconds = lockSeconds;
        this.maxEntries = maxEntries;
        this.ttlSeconds = ttlSeconds;
        this.hmacKey = new SecretKeySpec(hmacSecret.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM);
    }

    public synchronized void check(String email, String ip, Instant now) {
        purgeExpired(now);
        String key = key(email, ip);
        Attempt attempt = attempts.get(key);
        if (attempt != null && (attempt.lockedUntil == null || !attempt.lockedUntil.isAfter(now))
                && attempt.windowStart.plusSeconds(windowSeconds).isBefore(now)) {
            attempts.remove(key);
            attempt = null;
        }
        if (attempt != null && attempt.lockedUntil != null && attempt.lockedUntil.isAfter(now)) {
            logThrottle(email, ip, now);
            throw limited();
        }
        if (attempt == null && attempts.size() >= maxEntries) {
            logThrottle(email, ip, now);
            throw limited();
        }
    }

    public synchronized void onFailure(String email, String ip, Instant now) {
        purgeExpired(now);
        String key = key(email, ip);
        Attempt attempt = attempts.get(key);
        if (attempt != null && (attempt.lockedUntil == null || !attempt.lockedUntil.isAfter(now))
                && attempt.windowStart.plusSeconds(windowSeconds).isBefore(now)) {
            attempts.remove(key);
            attempt = null;
        }
        if (attempt == null) {
            if (attempts.size() >= maxEntries) {
                logThrottle(email, ip, now);
                throw limited();
            }
            attempt = new Attempt(now, 0, null, now.plusSeconds(ttlSeconds));
        }
        attempt.failures++;
        if (attempt.failures >= maxFailures) {
            attempt.lockedUntil = now.plusSeconds(lockSeconds);
            if (attempt.lockedUntil.isAfter(attempt.expiresAt)) {
                attempt.expiresAt = attempt.lockedUntil;
            }
        }
        attempts.put(key, attempt);
    }

    public synchronized void onSuccess(String email, String ip) {
        attempts.remove(key(email, ip));
    }

    private void purgeExpired(Instant now) {
        attempts.entrySet().removeIf(entry -> !entry.getValue().expiresAt.isAfter(now));
    }

    private String key(String email, String ip) {
        return hmac((email == null ? "" : email) + "|" + (ip == null ? "" : ip));
    }

    private void logThrottle(String email, String ip, Instant now) {
        auditLogs.save(new AuditLog(AuditLog.newId(), null, "AUTH_LOGIN_LOCKED", "user", null, ip, null,
            Map.of("emailHash", hmac(email == null ? "" : email)), now));
    }

    private static ResponseStatusException limited() {
        return new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many login attempts");
    }

    private String hmac(String value) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(hmacKey);
            byte[] digest = mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("HMAC unavailable", e);
        }
    }

    private static final class Attempt {
        private final Instant windowStart;
        private int failures;
        private Instant lockedUntil;
        private Instant expiresAt;

        private Attempt(Instant windowStart, int failures, Instant lockedUntil, Instant expiresAt) {
            this.windowStart = windowStart;
            this.failures = failures;
            this.lockedUntil = lockedUntil;
            this.expiresAt = expiresAt;
        }
    }
}
