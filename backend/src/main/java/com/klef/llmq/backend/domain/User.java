package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("users")
public class User {
    @Id
    private String id;

    private String email;
    private String normalizedEmail;

    private String passwordHash;
    private Role role;
    private UserStatus status;
    private Instant lastLoginAt;
    private Instant createdAt;
    private Instant updatedAt;

    protected User() {}

    public User(String id, String email, String passwordHash, Role role, UserStatus status, Instant now) {
        this.id = id;
        this.email = email.trim().toLowerCase(Locale.ROOT);
        this.normalizedEmail = this.email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.status = status;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getEmail() { return email; }
    public String getNormalizedEmail() { return normalizedEmail; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public UserStatus getStatus() { return status; }
    public Instant getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(Instant lastLoginAt) { this.lastLoginAt = lastLoginAt; this.updatedAt = lastLoginAt; }
}
