package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.domain.Project;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.AuditLogRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.ProjectService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.EnumSet;
import java.time.Instant;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects")
public class ProjectController {
    private final ProjectRepository projects;
    private final ProjectMemberRepository members;
    private final UserRepository users;
    private final ProjectService projectService;
    private final AuditLogRepository auditLogs;

    public ProjectController(ProjectRepository projects, ProjectMemberRepository members, UserRepository users,
                             ProjectService projectService, AuditLogRepository auditLogs) {
        this.projects = projects;
        this.members = members;
        this.users = users;
        this.projectService = projectService;
        this.auditLogs = auditLogs;
    }

    public record CreateProjectRequest(@NotBlank @Size(max = 200) String name, @NotBlank @Size(max = 120) String slug, @Size(max = 2000) String description) {}
    public record ProjectResponse(String id, String name, String slug, String description) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse create(@Valid @RequestBody CreateProjectRequest req, HttpServletRequest http) {
        var user = users.findById(AuthPrincipal.userId()).orElseThrow();
        if (user.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only account administrators can create projects");
        }
        Project project = projectService.create(user.getId(), req.name(), req.slug(), req.description(),
            http.getRemoteAddr(), ua(http));
        return new ProjectResponse(project.getId(), project.getName(), project.getSlug(), req.description());
    }

    @GetMapping("/{id}")
    public ProjectResponse get(@PathVariable String id, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        ProjectMember member = members.findByProjectIdAndUserId(id, userId).orElse(null);
        if (member == null) {
            auditLogs.save(new AuditLog(AuditLog.newId(), userId, "AUTHZ_ACCESS_DENIED", "project", id,
                http.getRemoteAddr(), ua(http), Map.of("reason", "not_member"), Instant.now()));
            throw new AccessDeniedException("No project access");
        }
        if (!EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER).contains(member.getRole())) {
            throw new AccessDeniedException("Project role cannot read projects");
        }
        Project project = projects.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        return new ProjectResponse(project.getId(), project.getName(), project.getSlug(), project.getDescription());
    }

    private static String ua(HttpServletRequest req) {
        String ua = req.getHeader("User-Agent");
        return ua == null ? null : ua.substring(0, Math.min(512, ua.length()));
    }
}
