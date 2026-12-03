package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.EvalRunService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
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
@RequestMapping("/api/v1/projects/{projectId}/runs")
public class EvalRunController {
    private final EvalRunService runService;
    private final ProjectMemberRepository members;

    public EvalRunController(EvalRunService runService, ProjectMemberRepository members) {
        this.runService = runService;
        this.members = members;
    }

    public record CreateRunRequest(@NotBlank String datasetVersionId,
                                   @NotBlank String promptVersionId,
                                   @NotBlank String modelConfigId) {}
    public record RunResponse(String id, String datasetVersionId, String promptVersionId,
                              String modelConfigId, String status, int totalItems,
                              int completedItems, int failedItems, Instant createdAt) {}
    public record StartRunRequest(@NotNull @Valid List<RunItemRequest> items) {}
    public record RunItemRequest(@NotBlank String datasetItemId, @NotBlank String input) {}
    public record RunItemResponse(String id, String datasetItemId, String input, String output,
                                  String status, long latencyMs, int tokenCount, Instant createdAt) {}

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RunResponse create(@PathVariable String projectId, @Valid @RequestBody CreateRunRequest req,
                              HttpServletRequest http) {
        checkMember(projectId, http);
        EvalRun run = runService.create(projectId, req.datasetVersionId(), req.promptVersionId(), req.modelConfigId());
        return new RunResponse(run.getId(), run.getDatasetVersionId(), run.getPromptVersionId(),
                run.getModelConfigId(), run.getStatus(), run.getTotalItems(),
                run.getCompletedItems(), run.getFailedItems(), run.getCreatedAt());
    }

    @PostMapping("/{runId}/start")
    public void start(@PathVariable String projectId, @PathVariable String runId,
                      @Valid @RequestBody StartRunRequest req, HttpServletRequest http) {
        checkMember(projectId, http);
        runService.startRun(runId, projectId, req.items().stream()
                .map(i -> new RunItem(null, runId, i.datasetItemId(), i.input(), Instant.now()))
                .toList());
    }

    @PostMapping("/{runId}/items/{itemId}/complete")
    public void complete(@PathVariable String projectId, @PathVariable String runId,
                         @PathVariable String itemId, @RequestBody CompleteRequest req,
                         HttpServletRequest http) {
        checkMember(projectId, http);
        runService.completeItem(runId, projectId, itemId, req.output(), req.latencyMs(), req.tokenCount());
    }

    @PostMapping("/{runId}/items/{itemId}/fail")
    public void fail(@PathVariable String projectId, @PathVariable String runId,
                     @PathVariable String itemId, @RequestBody FailRequest req,
                     HttpServletRequest http) {
        checkMember(projectId, http);
        runService.failItem(runId, projectId, itemId, req.errorMessage());
    }

    @GetMapping("/{runId}")
    public RunResponse get(@PathVariable String projectId, @PathVariable String runId,
                           HttpServletRequest http) {
        checkMember(projectId, http);
        EvalRun run = runService.getByIdAndProjectId(runId, projectId);
        return new RunResponse(run.getId(), run.getDatasetVersionId(), run.getPromptVersionId(),
                run.getModelConfigId(), run.getStatus(), run.getTotalItems(),
                run.getCompletedItems(), run.getFailedItems(), run.getCreatedAt());
    }

    @GetMapping
    public Page<RunResponse> list(@PathVariable String projectId, @PageableDefault(size = 20) Pageable pageable,
                                  HttpServletRequest http) {
        checkMember(projectId, http);
        return runService.findByProjectId(projectId, pageable)
                .map(r -> new RunResponse(r.getId(), r.getDatasetVersionId(), r.getPromptVersionId(),
                        r.getModelConfigId(), r.getStatus(), r.getTotalItems(),
                        r.getCompletedItems(), r.getFailedItems(), r.getCreatedAt()));
    }

    @GetMapping("/{runId}/items")
    public Page<RunItemResponse> listItems(@PathVariable String projectId, @PathVariable String runId,
                                           @PageableDefault(size = 50) Pageable pageable,
                                           HttpServletRequest http) {
        checkMember(projectId, http);
        return runService.findItems(projectId, runId, pageable)
                .map(i -> new RunItemResponse(i.getId(), i.getDatasetItemId(), i.getInput(),
                        i.getOutput(), i.getStatus(), i.getLatencyMs(), i.getTokenCount(), i.getCreatedAt()));
    }

    public record CompleteRequest(@NotBlank String output, long latencyMs, int tokenCount) {}
    public record FailRequest(@NotBlank String errorMessage) {}

    private void checkMember(String projectId, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        if (members.findByProjectIdAndUserId(projectId, userId).isEmpty()) {
            throw new AccessDeniedException("No project access");
        }
    }
}