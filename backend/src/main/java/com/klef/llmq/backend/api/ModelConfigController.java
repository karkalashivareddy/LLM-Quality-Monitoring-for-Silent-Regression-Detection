package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.ModelConfigService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Map;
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
                                     @Size(max = 5000) String encryptedApiKey) {}
    public record ModelResponse(String id, String name, String provider, String model,
                                Map<String, Object> parameters, Instant createdAt) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ModelResponse create(@PathVariable String projectId, @Valid @RequestBody CreateModelRequest req,
                                HttpServletRequest http) {
        checkMember(projectId, http);
        ModelConfig model = modelService.create(projectId, req.name(), req.provider(), req.model(),
                req.parameters(), req.encryptedApiKey());
        return new ModelResponse(model.getId(), model.getName(), model.getProvider(),
                model.getModel(), model.getParameters(), model.getCreatedAt());
    }

    @GetMapping
    public Page<ModelResponse> list(@PathVariable String projectId, @PageableDefault(size = 20) Pageable pageable,
                                    HttpServletRequest http) {
        checkMember(projectId, http);
        return modelService.findByProjectId(projectId, pageable)
                .map(m -> new ModelResponse(m.getId(), m.getName(), m.getProvider(),
                        m.getModel(), m.getParameters(), m.getCreatedAt()));
    }

    @GetMapping("/{modelId}")
    public ModelResponse get(@PathVariable String projectId, @PathVariable String modelId,
                             HttpServletRequest http) {
        checkMember(projectId, http);
        ModelConfig model = modelService.getByIdAndProjectId(modelId, projectId);
        return new ModelResponse(model.getId(), model.getName(), model.getProvider(),
                model.getModel(), model.getParameters(), model.getCreatedAt());
    }

    private void checkMember(String projectId, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        if (members.findByProjectIdAndUserId(projectId, userId).isEmpty()) {
            throw new AccessDeniedException("No project access");
        }
    }
}