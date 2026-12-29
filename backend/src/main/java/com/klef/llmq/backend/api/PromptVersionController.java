package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.PromptVersion;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.PromptVersionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/prompts")
public class PromptVersionController {
    private final PromptVersionService promptService;
    private final ProjectMemberRepository members;

    public PromptVersionController(PromptVersionService promptService, ProjectMemberRepository members) {
        this.promptService = promptService;
        this.members = members;
    }

    public record CreatePromptRequest(@NotBlank @Size(max = 200) String name,
                                      @NotBlank @Size(max = 50000) String template,
                                      @Size(max = 2000) String description) {}
    public record PromptResponse(String id, String name, String template, String description, int version,
                                 String lineageId, String parentVersionId, Instant createdAt) {}

    private static PromptResponse toResponse(PromptVersion prompt) {
        return new PromptResponse(prompt.getId(), prompt.getName(), prompt.getTemplate(), prompt.getDescription(),
                prompt.getVersion(), prompt.getLineageId(), prompt.getParentVersionId(), prompt.getCreatedAt());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PromptResponse create(@PathVariable String projectId, @Valid @RequestBody CreatePromptRequest req,
                                 HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        PromptVersion prompt = promptService.create(projectId, req.name(), req.template(), req.description());
        return toResponse(prompt);
    }

    @GetMapping
    public Page<PromptResponse> list(@PathVariable String projectId, @PageableDefault(size = 20) Pageable pageable,
                                     HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return promptService.findByProjectId(projectId, pageable)
                .map(PromptVersionController::toResponse);
    }

    @GetMapping("/{promptId}")
    public PromptResponse get(@PathVariable String projectId, @PathVariable String promptId,
                              HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        PromptVersion prompt = promptService.getByIdAndProjectId(promptId, projectId);
        return toResponse(prompt);
    }

    @PostMapping("/{promptId}/versions")
    @ResponseStatus(HttpStatus.CREATED)
    public PromptResponse createVersion(@PathVariable String projectId, @PathVariable String promptId,
                                        @Valid @RequestBody CreateVersionRequest req, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        return toResponse(promptService.createVersion(projectId, promptId, req.template(), req.description()));
    }

    public record CreateVersionRequest(@NotBlank @Size(max = 50000) String template,
                                       @Size(max = 2000) String description) {}

    @GetMapping("/{promptId}/versions")
    public Page<PromptResponse> lineage(@PathVariable String projectId, @PathVariable String promptId,
                                         @PageableDefault(size = 20, sort = "version", direction = org.springframework.data.domain.Sort.Direction.DESC) Pageable pageable, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return promptService.findLineage(projectId, promptId, pageable).map(PromptVersionController::toResponse);
    }

    @DeleteMapping("/{promptId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String projectId, @PathVariable String promptId, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        promptService.delete(projectId, promptId);
    }

    private void requireRole(String projectId, HttpServletRequest http, java.util.Set<Role> allowed) {
        String userId = AuthPrincipal.userId();
        var member = members.findByProjectIdAndUserId(projectId, userId).orElse(null);
        if (member == null) {
            throw new AccessDeniedException("No project access");
        }
        if (!allowed.contains(member.getRole())) {
            throw new AccessDeniedException("Insufficient project role");
        }
    }
}
