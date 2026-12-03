package com.klef.llmq.backend.service;

import com.klef.llmq.backend.api.dto.AuthDtos.AuthResponse;
import com.klef.llmq.backend.api.dto.AuthDtos.UserResponse;
import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.domain.RefreshToken;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.AuditLogRepository;
import com.klef.llmq.backend.repository.RefreshTokenRepository;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.security.JwtService;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RefreshTokenRotationService {
    private final RefreshTokenRepository refreshTokens;
    private final AuditLogRepository auditLogs;
    private final UserRepository users;
    private final MongoTemplate mongo;
    private final JwtService jwtService;
    private final long refreshDays;

    public RefreshTokenRotationService(RefreshTokenRepository refreshTokens, AuditLogRepository auditLogs,
                                       UserRepository users, MongoTemplate mongo, JwtService jwtService,
                                       @Value("${app.security.refresh-token-days}") long refreshDays) {
        this.refreshTokens = refreshTokens;
        this.auditLogs = auditLogs;
        this.users = users;
        this.mongo = mongo;
        this.jwtService = jwtService;
        this.refreshDays = refreshDays;
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public AuthService.AuthResult rotate(String rawRefresh, String ip, String ua) {
        Instant now = Instant.now();
        if (rawRefresh == null || rawRefresh.isBlank()) {
            throw invalidToken();
        }

        String tokenHash = AuthService.hash(rawRefresh);
        RefreshToken observed = refreshTokens.findByTokenHash(tokenHash)
            .orElseThrow(RefreshTokenRotationService::invalidToken);
        if (observed.getRevokedAt() != null) {
            rejectReuse(observed, ip, ua, now);
        }
        if (!observed.getExpiresAt().isAfter(now)) {
            audit(observed.getUserId(), "AUTH_REFRESH_EXPIRED", "refresh_token", observed.getId(), ip, ua, now);
            throw invalidToken();
        }

        User user = users.findById(observed.getUserId()).orElse(null);
        if (user == null || user.getStatus() != UserStatus.ACTIVE) {
            revokeFamily(observed.getFamilyId(), now);
            audit(observed.getUserId(), "AUTH_REFRESH_DISABLED", "refresh_token", observed.getId(), ip, ua, now);
            throw invalidToken();
        }

        Query activeToken = Query.query(Criteria.where("id").is(observed.getId())
            .and("revokedAt").is(null).and("expiresAt").gt(now));
        RefreshToken consumed = mongo.findAndModify(activeToken, new Update().set("revokedAt", now),
            FindAndModifyOptions.options().returnNew(false), RefreshToken.class);
        if (consumed == null) {
            RefreshToken current = refreshTokens.findByTokenHash(tokenHash)
                .orElseThrow(RefreshTokenRotationService::invalidToken);
            if (current.getRevokedAt() != null) {
                rejectReuse(current, ip, ua, now);
            }
            if (!current.getExpiresAt().isAfter(now)) {
                audit(current.getUserId(), "AUTH_REFRESH_EXPIRED", "refresh_token", current.getId(), ip, ua, now);
            }
            throw invalidToken();
        }

        String access = jwtService.createAccessToken(user.getId(), user.getEmail(), user.getRole().name());
        String nextRaw = UUID.randomUUID() + "." + UUID.randomUUID();
        RefreshToken next = new RefreshToken(RefreshToken.newId(), user.getId(), AuthService.hash(nextRaw),
            consumed.getFamilyId(), now.plus(refreshDays, ChronoUnit.DAYS), consumed.getId(), now);
        refreshTokens.save(next);
        audit(user.getId(), "AUTH_REFRESH_ROTATED", "refresh_token", consumed.getId(), ip, ua, now);
        return new AuthService.AuthResult(new AuthResponse(access,
            new UserResponse(user.getId(), user.getEmail(), user.getRole().name())), nextRaw, next.getExpiresAt());
    }

    private void rejectReuse(RefreshToken token, String ip, String ua, Instant now) {
        revokeFamily(token.getFamilyId(), now);
        audit(token.getUserId(), "AUTH_REFRESH_REUSE_DETECTED", "refresh_token_family", token.getFamilyId(), ip, ua, now);
        throw invalidToken();
    }

    private void revokeFamily(String familyId, Instant now) {
        if (familyId == null) return;
        Query activeFamily = Query.query(Criteria.where("familyId").is(familyId).and("revokedAt").is(null));
        mongo.updateMulti(activeFamily, new Update().set("revokedAt", now), RefreshToken.class);
    }

    private void audit(String actorId, String action, String entity, String entityId, String ip, String ua, Instant at) {
        auditLogs.save(new AuditLog(AuditLog.newId(), actorId, action, entity, entityId, ip, ua, Map.of(), at));
    }

    private static BadCredentialsException invalidToken() {
        return new BadCredentialsException("Invalid refresh token");
    }
}
