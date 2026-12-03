package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("audit_log")
public class AuditLog {
    @Id
    private String id;
    private String actorId;
    private String action;
    private String entity;
    private String entityId;
    private String ip;
    private String userAgent;
    private Map<String, Object> details;
    private Instant at;

    protected AuditLog() {}

    public AuditLog(String id, String actorId, String action, String entity, String entityId, String ip, String userAgent, Map<String, Object> details, Instant at) {
        this.id = id;
        this.actorId = actorId;
        this.action = action;
        this.entity = entity;
        this.entityId = entityId;
        this.ip = ip;
        this.userAgent = userAgent;
        this.details = details;
        this.at = at;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getActorId() { return actorId; }
    public String getAction() { return action; }
    public String getEntity() { return entity; }
    public String getEntityId() { return entityId; }
    public String getIp() { return ip; }
    public String getUserAgent() { return userAgent; }
    public Map<String, Object> getDetails() { return details; }
    public Instant getAt() { return at; }
}
