package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.Project;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repo.ProjectMemberRepository;
import com.klef.llmq.backend.repo.ProjectRepository;
import com.klef.llmq.backend.repo.UserRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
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

    public ProjectController(ProjectRepository projects, ProjectMemberRepository members, UserRepository users) {
        this.projects = projects;
        this.members = members;
        this.users = users;
    }

    public record CreateProjectRequest(@NotBlank @Size(max = 200) String name, @NotBlank @Size(max = 120) String slug, @Size(max = 2000) String description) {}
    public record ProjectResponse(String id, String name, String slug, String description) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse create(@Valid @RequestBody CreateProjectRequest req) {
        Instant now = Instant.now();
        var user = users.findById(AuthPrincipal.userId()).orElseThrow();
        Project project = projects.save(new Project(Project.newId(), req.name().trim(), req.slug().trim(), req.description(), now));
        members.save(new ProjectMember(ProjectMember.newId(), project.getId(), user.getId(), Role.ADMIN, now));
        return new ProjectResponse(project.getId(), project.getName(), project.getSlug(), req.description());
    }

    @GetMapping("/{id}")
    public ProjectResponse get(@PathVariable String id) {
        String userId = AuthPrincipal.userId();
        members.findByProjectIdAndUserId(id, userId).orElseThrow(() -> new AccessDeniedException("No project access"));
        Project project = projects.findById(id).orElseThrow(() -> new IllegalArgumentException("Project not found"));
        return new ProjectResponse(project.getId(), project.getName(), project.getSlug(), null);
    }
}

