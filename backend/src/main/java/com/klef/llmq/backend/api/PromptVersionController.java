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
    public record PromptResponse(String id, String name, String template, String description, int version, Instant createdAt) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PromptResponse create(@PathVariable String projectId, @Valid @RequestBody CreatePromptRequest req,
                                 HttpServletRequest http) {
        checkMember(projectId, http);
        PromptVersion prompt = promptService.create(projectId, req.name(), req.template(), req.description());
        return new PromptResponse(prompt.getId(), prompt.getName(), prompt.getTemplate(),
                prompt.getDescription(), prompt.getVersion(), prompt.getCreatedAt());
    }

    @GetMapping
    public Page<PromptResponse> list(@PathVariable String projectId, @PageableDefault(size = 20) Pageable pageable,
                                     HttpServletRequest http) {
        checkMember(projectId, http);
        return promptService.findByProjectId(projectId, pageable)
                .map(p -> new PromptResponse(p.getId(), p.getName(), p.getTemplate(),
                        p.getDescription(), p.getVersion(), p.getCreatedAt()));
    }

    @GetMapping("/{promptId}")
    public PromptResponse get(@PathVariable String projectId, @PathVariable String promptId,
                              HttpServletRequest http) {
        checkMember(projectId, http);
        PromptVersion prompt = promptService.getByIdAndProjectId(promptId, projectId);
        return new PromptResponse(prompt.getId(), prompt.getName(), prompt.getTemplate(),
                prompt.getDescription(), prompt.getVersion(), prompt.getCreatedAt());
    }

    private void checkMember(String projectId, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        if (members.findByProjectIdAndUserId(projectId, userId).isEmpty()) {
            throw new AccessDeniedException("No project access");
        }
    }
}