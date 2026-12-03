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
}
