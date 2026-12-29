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
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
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

    public record CreateProjectRequest(@NotBlank @Size(max = 200) String name, @Size(max = 120) String slug, @Size(max = 2000) String description) {}
    public record ProjectResponse(String id, String name, String slug, String description, String role, Instant created_at) {}
    public record UpdateProjectRequest(@NotBlank @Size(max = 200) String name, @Size(max = 2000) String description) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse create(@Valid @RequestBody CreateProjectRequest req, HttpServletRequest http) {
        var user = users.findById(AuthPrincipal.userId()).orElseThrow();
        if (user.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only account administrators can create projects");
        }
        String baseSlug = (req.slug() == null || req.slug().isBlank()) ? slugify(req.name()) : req.slug().trim();
        String slug = ensureUniqueSlug(baseSlug);
        Project project = projectService.create(user.getId(), req.name(), slug, req.description(),
            http.getRemoteAddr(), ua(http));
        return new ProjectResponse(project.getId(), project.getName(), project.getSlug(), project.getDescription(), "ADMIN", project.getCreatedAt());
    }

    @GetMapping
    public List<ProjectResponse> list(HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        List<ProjectMember> memberships = members.findByUserId(userId);
        return memberships.stream().map(m -> {
            Project p = projects.findById(m.getProjectId()).orElse(null);
            if (p == null) return null;
            return new ProjectResponse(p.getId(), p.getName(), p.getSlug(), p.getDescription(), m.getRole().name(), p.getCreatedAt());
        }).filter(java.util.Objects::nonNull).toList();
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
        return new ProjectResponse(project.getId(), project.getName(), project.getSlug(), project.getDescription(), member.getRole().name(), project.getCreatedAt());
    }

    @PatchMapping("/{id}")
    public ProjectResponse update(@PathVariable String id, @Valid @RequestBody UpdateProjectRequest req, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        ProjectMember actor = requireMember(id, userId, http);
        if (actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only project admins can update project settings");
        }
        Project updated = projectService.update(id, req.name(), req.description(), userId, http.getRemoteAddr(), ua(http));
        return new ProjectResponse(updated.getId(), updated.getName(), updated.getSlug(), updated.getDescription(), actor.getRole().name(), updated.getCreatedAt());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        ProjectMember actor = requireMember(id, userId, http);
        if (actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only project admins can delete projects");
        }
        projectService.delete(id, userId, http.getRemoteAddr(), ua(http));
    }

    private String ensureUniqueSlug(String base) {
        String slug = base;
        int i = 2;
        while (slugExists(slug)) {
            slug = base + "-" + i++;
        }
        return slug;
    }

    private boolean slugExists(String slug) {
        final String candidate = slug;
        return projects.findAll().stream().anyMatch(p -> candidate.equals(p.getSlug()));
    }

    private static String slugify(String name) {
        String s = name == null ? "project" : name.toLowerCase().trim().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return s.isBlank() ? "project" : s.substring(0, Math.min(120, s.length()));
    }


    public record MemberResponse(String userId, String email, String role) {}
    public record AddMemberRequest(@NotBlank @Size(max = 320) String email, @NotBlank String role) {}
    public record UpdateMemberRoleRequest(@NotBlank String role) {}

    @GetMapping("/{id}/members")
    public List<MemberResponse> listMembers(@PathVariable String id, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        ProjectMember actor = requireMember(id, userId, http);
        if (!EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER).contains(actor.getRole())) {
            throw new AccessDeniedException("No project access");
        }
        return members.findByProjectId(id).stream().map(m -> {
            var u = users.findById(m.getUserId()).orElse(null);
            return new MemberResponse(m.getUserId(), u != null ? u.getEmail() : m.getUserId(), m.getRole().name());
        }).toList();
    }

    @PostMapping("/{id}/members")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addMember(@PathVariable String id, @Valid @RequestBody AddMemberRequest req, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        ProjectMember actor = requireMember(id, userId, http);
        if (actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only project admins can manage members");
        }
        Role role = parseRole(req.role());
        var target = users.findByNormalizedEmail(req.email().trim().toLowerCase())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (members.findByProjectIdAndUserId(id, target.getId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User is already a member");
        }
        members.save(new ProjectMember(ProjectMember.newId(), id, target.getId(), role, Instant.now()));
        auditLogs.save(new AuditLog(AuditLog.newId(), userId, "PROJECT_MEMBER_ADDED", "project", id,
            http.getRemoteAddr(), ua(http), Map.of("targetUserId", target.getId(), "role", role.name()), Instant.now()));
    }

    @PatchMapping("/{id}/members/{memberUserId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateMemberRole(@PathVariable String id, @PathVariable String memberUserId,
                                 @Valid @RequestBody UpdateMemberRoleRequest req, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        ProjectMember actor = requireMember(id, userId, http);
        if (actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only project admins can manage members");
        }
        ProjectMember target = members.findByProjectIdAndUserId(id, memberUserId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found"));
        Role newRole = parseRole(req.role());
        if (target.getRole() == Role.ADMIN && newRole != Role.ADMIN &&
                members.findByProjectId(id).stream().filter(m -> m.getRole() == Role.ADMIN).count() <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A project must retain an admin");
        }
        target.setRole(newRole, Instant.now());
        members.save(target);
        auditLogs.save(new AuditLog(AuditLog.newId(), userId, "PROJECT_MEMBER_ROLE_UPDATED", "project", id,
            http.getRemoteAddr(), ua(http), Map.of("targetUserId", memberUserId, "role", newRole.name()), Instant.now()));
    }

    @DeleteMapping("/{id}/members/{memberUserId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@PathVariable String id, @PathVariable String memberUserId, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        ProjectMember actor = requireMember(id, userId, http);
        if (actor.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Only project admins can manage members");
        }
        ProjectMember target = members.findByProjectIdAndUserId(id, memberUserId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Member not found"));
        if (target.getRole() == Role.ADMIN &&
                members.findByProjectId(id).stream().filter(m -> m.getRole() == Role.ADMIN).count() <= 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A project must retain an admin");
        }
        members.delete(target);
        auditLogs.save(new AuditLog(AuditLog.newId(), userId, "PROJECT_MEMBER_REMOVED", "project", id,
            http.getRemoteAddr(), ua(http), Map.of("targetUserId", memberUserId), Instant.now()));
    }

    private ProjectMember requireMember(String projectId, String userId, HttpServletRequest http) {
        ProjectMember member = members.findByProjectIdAndUserId(projectId, userId).orElse(null);
        if (member == null) {
            auditLogs.save(new AuditLog(AuditLog.newId(), userId, "AUTHZ_ACCESS_DENIED", "project", projectId,
                http.getRemoteAddr(), ua(http), Map.of("reason", "not_member"), Instant.now()));
            throw new AccessDeniedException("No project access");
        }
        return member;
    }

    private static Role parseRole(String raw) {
        try {
            return Role.valueOf(raw.trim().toUpperCase());
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid role");
        }
    }
    private static String ua(HttpServletRequest req) {
        String ua = req.getHeader("User-Agent");
        return ua == null ? null : ua.substring(0, Math.min(512, ua.length()));
    }
}
