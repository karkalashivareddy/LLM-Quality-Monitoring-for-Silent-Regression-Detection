package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.repo.AuditLogRepository;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LoginThrottleService {
    private final AuditLogRepository auditLogs;
    private final int maxFailures;
    private final long windowSeconds;
    private final long lockSeconds;
    private final ConcurrentHashMap<String, Attempt> attempts = new ConcurrentHashMap<>();

    public LoginThrottleService(AuditLogRepository auditLogs,
                                @Value("${app.security.login.max-failures:5}") int maxFailures,
                                @Value("${app.security.login.window-seconds:300}") long windowSeconds,
                                @Value("${app.security.login.lock-seconds:900}") long lockSeconds) {
        this.auditLogs = auditLogs;
        this.maxFailures = maxFailures;
        this.windowSeconds = windowSeconds;
        this.lockSeconds = lockSeconds;
    }

    public void check(String email, String ip, Instant now) {
        String key = key(email, ip);
        Attempt a = attempts.get(key);
        if (a == null) return;
        if (a.lockedUntil != null && a.lockedUntil.isAfter(now)) {
            auditLogs.save(new AuditLog(AuditLog.newId(), null, "AUTH_LOGIN_LOCKED", "user", null, ip, null,
                Map.of("emailHash", Integer.toHexString(email.hashCode())), now));
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many login attempts");
        }
        if (a.windowStart.plusSeconds(windowSeconds).isBefore(now)) {
            attempts.remove(key);
        }
    }

    public void onFailure(String email, String ip, Instant now) {
        String key = key(email, ip);
        attempts.compute(key, (k, a) -> {
            if (a == null || a.windowStart.plusSeconds(windowSeconds).isBefore(now)) {
                a = new Attempt(now, 0, null);
            }
            a.failures++;
            if (a.failures >= maxFailures) {
                a.lockedUntil = now.plusSeconds(lockSeconds);
            }
            return a;
        });
    }

    public void onSuccess(String email, String ip) {
        attempts.remove(key(email, ip));
    }

    private static String key(String email, String ip) {
        return (email == null ? "" : email.toLowerCase()) + "|" + (ip == null ? "" : ip);
    }

    static final class Attempt {
        Instant windowStart;
        int failures;
        Instant lockedUntil;
        Attempt(Instant windowStart, int failures, Instant lockedUntil) {
            this.windowStart = windowStart;
            this.failures = failures;
            this.lockedUntil = lockedUntil;
        }
    }
}
