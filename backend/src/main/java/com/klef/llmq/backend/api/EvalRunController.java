package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.EvalRunService;
import com.klef.llmq.backend.service.DatasetService;
import com.klef.llmq.backend.service.ModelConfigService;
import com.klef.llmq.backend.service.PromptVersionService;
import com.klef.llmq.backend.service.RunSnapshotService;
import com.klef.llmq.backend.domain.RunSnapshot;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import java.util.EnumSet;
import java.time.Instant;
import java.util.List;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/runs")
public class EvalRunController {
    private final EvalRunService runService;
    private final ProjectMemberRepository members;
    private final DatasetService datasetService;
    private final PromptVersionService promptService;
    private final ModelConfigService modelService;
    private final RunSnapshotService snapshotService;

    public EvalRunController(EvalRunService runService, ProjectMemberRepository members, DatasetService datasetService,
                             PromptVersionService promptService, ModelConfigService modelService,
                             RunSnapshotService snapshotService) {
        this.runService = runService;
        this.members = members;
        this.datasetService = datasetService;
        this.promptService = promptService;
        this.modelService = modelService;
        this.snapshotService = snapshotService;
    }

    public record CreateRunRequest(@NotBlank String datasetVersionId,
                                   @NotBlank String promptVersionId,
                                   @NotBlank String modelConfigId) {}
    public record RunResponse(String id, String datasetVersionId, String promptVersionId,
                              String modelConfigId, String status, int totalItems,
                              int completedItems, int failedItems, Instant createdAt) {}
    public record RunItemResponse(String id, String datasetItemId, String input, String expectedOutput, String rubric,
                                  String output, String status, long latencyMs, int tokenCount,
                                  List<MetricScoreResponse> scores, Instant createdAt) {}
    public record MetricScoreResponse(String name, double value) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RunResponse create(@PathVariable String projectId, @Valid @RequestBody CreateRunRequest req,
                              HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        datasetService.validateVersionForProject(projectId, req.datasetVersionId());
        promptService.getByIdAndProjectId(req.promptVersionId(), projectId);
        modelService.getByIdAndProjectId(req.modelConfigId(), projectId);
        EvalRun run = runService.create(projectId, req.datasetVersionId(), req.promptVersionId(), req.modelConfigId());
        return new RunResponse(run.getId(), run.getDatasetVersionId(), run.getPromptVersionId(),
                run.getModelConfigId(), run.getStatus(), run.getTotalItems(),
                run.getCompletedItems(), run.getFailedItems(), run.getCreatedAt());
    }

    @GetMapping("/{runId}")
    public RunResponse get(@PathVariable String projectId, @PathVariable String runId,
                           HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        EvalRun run = runService.getByIdAndProjectId(runId, projectId);
        return new RunResponse(run.getId(), run.getDatasetVersionId(), run.getPromptVersionId(),
                run.getModelConfigId(), run.getStatus(), run.getTotalItems(),
                run.getCompletedItems(), run.getFailedItems(), run.getCreatedAt());
    }

    @GetMapping("/{runId}/snapshot")
    public RunSnapshot getSnapshot(@PathVariable String projectId, @PathVariable String runId,
                                   HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        runService.getByIdAndProjectId(runId, projectId);
        return snapshotService.getByRunId(runId, projectId);
    }

    @GetMapping
    public Page<RunResponse> list(@PathVariable String projectId, @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
                                  HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return runService.findByProjectId(projectId, pageable)
                .map(r -> new RunResponse(r.getId(), r.getDatasetVersionId(), r.getPromptVersionId(),
                        r.getModelConfigId(), r.getStatus(), r.getTotalItems(),
                        r.getCompletedItems(), r.getFailedItems(), r.getCreatedAt()));
    }

    @GetMapping("/{runId}/items")
    public Page<RunItemResponse> listItems(@PathVariable String projectId, @PathVariable String runId,
                                           @PageableDefault(size = 50) Pageable pageable,
                                           HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return runService.findItems(projectId, runId, pageable)
                .map(i -> new RunItemResponse(i.getId(), i.getDatasetItemId(), i.getInput(), i.getExpectedOutput(), i.getRubric(),
                        i.getOutput(), i.getStatus(), i.getLatencyMs(), i.getTokenCount(),
                        runService.listScoresForItem(projectId, runId, i.getId()).stream()
                                .map(score -> new MetricScoreResponse(score.getMetricName(), score.getValue())).toList(),
                        i.getCreatedAt()));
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
