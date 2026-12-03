package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("refresh_tokens")
public class RefreshToken {
    @Id
    private String id;
    private String userId;
    @Indexed(unique = true)
    private String tokenHash;
    private String familyId;
    private Instant expiresAt;
    private Instant revokedAt;
    private String rotatedFrom;
    private Instant createdAt;

    protected RefreshToken() {}

    public RefreshToken(String id, String userId, String tokenHash, String familyId, Instant expiresAt, String rotatedFrom, Instant now) {
        this.id = id;
        this.userId = userId;
        this.tokenHash = tokenHash;
        this.familyId = familyId;
        this.expiresAt = expiresAt;
        this.rotatedFrom = rotatedFrom;
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getUserId() { return userId; }
    public String getTokenHash() { return tokenHash; }
    public String getFamilyId() { return familyId; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getRevokedAt() { return revokedAt; }
    public String getRotatedFrom() { return rotatedFrom; }
    public boolean isActive(Instant now) { return revokedAt == null && expiresAt.isAfter(now); }
    public void revoke(Instant now) { this.revokedAt = now; }
}
