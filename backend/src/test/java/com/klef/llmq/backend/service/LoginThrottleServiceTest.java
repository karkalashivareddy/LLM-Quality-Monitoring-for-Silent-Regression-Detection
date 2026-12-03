package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.repository.AuditLogRepository;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class LoginThrottleServiceTest {
    @Test
    void locksAfterMaxFailures() {
        AuditLogRepository auditLogs = mock(AuditLogRepository.class);
        when(auditLogs.save(org.mockito.ArgumentMatchers.any(AuditLog.class))).thenAnswer(i -> i.getArgument(0));
        LoginThrottleService svc = new LoginThrottleService(auditLogs, 3, 300, 900, 2, 3600,
            "unit-test-throttle-secret-with-at-least-thirty-two-bytes");
        Instant now = Instant.parse("2026-01-01T00:00:00Z");
        svc.onFailure("a@x.com", "127.0.0.1", now);
        svc.onFailure("a@x.com", "127.0.0.1", now.plusSeconds(1));
        svc.onFailure("a@x.com", "127.0.0.1", now.plusSeconds(2));
        assertThatThrownBy(() -> svc.check("a@x.com", "127.0.0.1", now.plusSeconds(3)))
            .isInstanceOf(ResponseStatusException.class)
            .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode().value()).isEqualTo(429));
    }

    @Test
    void successClearsFailures() {
        AuditLogRepository auditLogs = mock(AuditLogRepository.class);
        when(auditLogs.save(org.mockito.ArgumentMatchers.any(AuditLog.class))).thenAnswer(i -> i.getArgument(0));
        LoginThrottleService svc = new LoginThrottleService(auditLogs, 3, 300, 900, 2, 3600,
            "unit-test-throttle-secret-with-at-least-thirty-two-bytes");
        Instant now = Instant.parse("2026-01-01T00:00:00Z");
        svc.onFailure("a@x.com", "127.0.0.1", now);
        svc.onFailure("a@x.com", "127.0.0.1", now.plusSeconds(1));
        svc.onSuccess("a@x.com", "127.0.0.1");
        svc.onFailure("a@x.com", "127.0.0.1", now.plusSeconds(2));
        svc.check("a@x.com", "127.0.0.1", now.plusSeconds(3));
    }

    @Test
    void boundsEntryCountAndExpiresOldAttempts() {
        AuditLogRepository auditLogs = mock(AuditLogRepository.class);
        when(auditLogs.save(org.mockito.ArgumentMatchers.any(AuditLog.class))).thenAnswer(i -> i.getArgument(0));
        LoginThrottleService svc = new LoginThrottleService(auditLogs, 3, 300, 900, 2, 60,
            "unit-test-throttle-secret-with-at-least-thirty-two-bytes");
        Instant now = Instant.parse("2026-01-01T00:00:00Z");
        svc.onFailure("a@x.com", "127.0.0.1", now);
        svc.onFailure("b@x.com", "127.0.0.1", now);
        assertThatThrownBy(() -> svc.check("c@x.com", "127.0.0.1", now))
            .isInstanceOf(ResponseStatusException.class);
        svc.check("c@x.com", "127.0.0.1", now.plusSeconds(61));
    }
}
