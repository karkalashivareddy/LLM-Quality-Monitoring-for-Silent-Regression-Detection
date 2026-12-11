package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("project_members")
@CompoundIndex(name = "project_user_unique", def = "{'projectId': 1, 'userId': 1}", unique = true)
public class ProjectMember {
    @Id
    private String id;
    private String projectId;
    private String userId;
    private Role role;
    private Instant createdAt;
    private Instant updatedAt;

    protected ProjectMember() {}

    public ProjectMember(String id, String projectId, String userId, Role role, Instant now) {
        this.id = id;
        this.projectId = projectId;
        this.userId = userId;
        this.role = role;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public String getUserId() { return userId; }
    public Role getRole() { return role; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setRole(Role role, Instant now) { this.role = role; this.updatedAt = now; }
}
