package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.domain.Project;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.AuditLogRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import java.time.Instant;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {
    private final ProjectRepository projects;
    private final ProjectMemberRepository members;
    private final AuditLogRepository auditLogs;

    public ProjectService(ProjectRepository projects, ProjectMemberRepository members, AuditLogRepository auditLogs) {
        this.projects = projects;
        this.members = members;
        this.auditLogs = auditLogs;
    }

    @Transactional
    public Project create(String userId, String name, String slug, String description, String ip, String userAgent) {
        Instant now = Instant.now();
        Project project = projects.save(new Project(Project.newId(), name.trim(), slug.trim(), description, now));
        members.save(new ProjectMember(ProjectMember.newId(), project.getId(), userId, Role.ADMIN, now));
        auditLogs.save(new AuditLog(AuditLog.newId(), userId, "PROJECT_CREATED", "project", project.getId(),
            ip, userAgent, Map.of("slug", project.getSlug()), now));
        return project;
    }

    @Transactional
    public Project update(String projectId, String name, String description, String actorUserId, String ip, String userAgent) {
        Project project = projects.findById(projectId).orElseThrow(() -> new IllegalArgumentException("Project not found"));
        project.update(name.trim(), description, Instant.now());
        Project saved = projects.save(project);
        auditLogs.save(new AuditLog(AuditLog.newId(), actorUserId, "PROJECT_UPDATED", "project", projectId,
            ip, userAgent, Map.of("name", saved.getName()), Instant.now()));
        return saved;
    }

    @Transactional
    public void delete(String projectId, String actorUserId, String ip, String userAgent) {
        Project project = projects.findById(projectId).orElseThrow(() -> new IllegalArgumentException("Project not found"));
        members.findByProjectId(projectId).forEach(members::delete);
        projects.delete(project);
        auditLogs.save(new AuditLog(AuditLog.newId(), actorUserId, "PROJECT_DELETED", "project", projectId,
            ip, userAgent, Map.of("slug", project.getSlug()), Instant.now()));
    }
}
