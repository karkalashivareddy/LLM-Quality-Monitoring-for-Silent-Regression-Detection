package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.ModelConfigService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.EnumSet;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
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
@RequestMapping("/api/v1/projects/{projectId}/models")
public class ModelConfigController {
    private final ModelConfigService modelService;
    private final ProjectMemberRepository members;

    public ModelConfigController(ModelConfigService modelService, ProjectMemberRepository members) {
        this.modelService = modelService;
        this.members = members;
    }

    public record CreateModelRequest(@NotBlank @Size(max = 200) String name,
                                     @NotBlank @Size(max = 100) String provider,
                                     @NotBlank @Size(max = 100) String model,
                                     Map<String, Object> parameters,
                                     @Size(max = 5000) String apiKey) {}
    public record UpdateModelRequest(@NotBlank @Size(max = 200) String name,
                                     @NotBlank @Size(max = 100) String provider,
                                     @NotBlank @Size(max = 100) String model,
                                     Map<String, Object> parameters,
                                     @Size(max = 5000) String apiKey) {}
    public record ModelResponse(String id, String name, String provider, String model,
                                Map<String, Object> parameters, Instant createdAt) {}
    public record ModelTestResponse(boolean success, long latencyMs, String modelName, String error) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ModelResponse create(@PathVariable String projectId, @Valid @RequestBody CreateModelRequest req,
                                HttpServletRequest http) {
        requireRole(projectId, Role.ADMIN, Role.EDITOR);
        ModelConfig model = modelService.create(projectId, req.name(), req.provider(), req.model(),
                req.parameters(), req.apiKey());
        return new ModelResponse(model.getId(), model.getName(), model.getProvider(),
                model.getModel(), model.getParameters(), model.getCreatedAt());
    }

    @GetMapping
    public Page<ModelResponse> list(@PathVariable String projectId, @PageableDefault(size = 20) Pageable pageable,
                                    HttpServletRequest http) {
        requireRole(projectId, Role.ADMIN, Role.EDITOR, Role.VIEWER);
        return modelService.findByProjectId(projectId, pageable)
                .map(m -> new ModelResponse(m.getId(), m.getName(), m.getProvider(),
                        m.getModel(), m.getParameters(), m.getCreatedAt()));
    }

    @GetMapping("/{modelId}")
    public ModelResponse get(@PathVariable String projectId, @PathVariable String modelId,
                             HttpServletRequest http) {
        requireRole(projectId, Role.ADMIN, Role.EDITOR, Role.VIEWER);
        ModelConfig model = modelService.getByIdAndProjectId(modelId, projectId);
        return new ModelResponse(model.getId(), model.getName(), model.getProvider(),
                model.getModel(), model.getParameters(), model.getCreatedAt());
    }

    @PatchMapping("/{modelId}")
    public ModelResponse update(@PathVariable String projectId, @PathVariable String modelId,
                                @Valid @RequestBody UpdateModelRequest req, HttpServletRequest http) {
        requireRole(projectId, Role.ADMIN, Role.EDITOR);
        ModelConfig model = modelService.update(projectId, modelId, req.name(), req.provider(), req.model(),
                req.parameters(), req.apiKey());
        return new ModelResponse(model.getId(), model.getName(), model.getProvider(),
                model.getModel(), model.getParameters(), model.getCreatedAt());
    }

    @DeleteMapping("/{modelId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String projectId, @PathVariable String modelId, HttpServletRequest http) {
        requireRole(projectId, Role.ADMIN, Role.EDITOR);
        modelService.delete(projectId, modelId);
    }

    @PostMapping("/{modelId}/test")
    public ModelTestResponse test(@PathVariable String projectId, @PathVariable String modelId, HttpServletRequest http) {
        requireRole(projectId, Role.ADMIN, Role.EDITOR, Role.VIEWER);
        ModelConfig model = modelService.getByIdAndProjectId(modelId, projectId);
        long start = System.currentTimeMillis();
        boolean mock = "mock".equalsIgnoreCase(model.getProvider());
        if (mock) {
            return new ModelTestResponse(true, Math.max(1, System.currentTimeMillis() - start), model.getModel(), null);
        }
        // Safety: do not make real external provider calls from this endpoint by default.
        return new ModelTestResponse(false, Math.max(1, System.currentTimeMillis() - start), model.getModel(),
                "Live provider connectivity test is disabled in this server build; use mock provider or run execution smoke with configured environment.");
    }

    private void requireRole(String projectId, Role... allowed) {
        String userId = AuthPrincipal.userId();
        var member = members.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new AccessDeniedException("No project access"));
        if (!EnumSet.copyOf(java.util.Arrays.asList(allowed)).contains(member.getRole())) {
            throw new AccessDeniedException("Insufficient project role");
        }
    }
}
