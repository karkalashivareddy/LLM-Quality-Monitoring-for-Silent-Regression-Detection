package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.DatasetItem;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.executor.JobRunner;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.DatasetService;
import com.klef.llmq.backend.service.EvalRunService;
import com.klef.llmq.backend.service.PromptVersionService;
import com.klef.llmq.backend.service.RunSnapshotService;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/runs")
public class JobRunnerController {
    private final JobRunner jobRunner;
    private final ProjectMemberRepository members;
    private final EvalRunService runService;
    private final DatasetService datasetService;
    private final PromptVersionService promptVersionService;
    private final RunSnapshotService snapshotService;

    public JobRunnerController(JobRunner jobRunner, ProjectMemberRepository members,
                               EvalRunService runService, DatasetService datasetService, PromptVersionService promptVersionService,
                               RunSnapshotService snapshotService) {
        this.jobRunner = jobRunner;
        this.members = members;
        this.runService = runService;
        this.datasetService = datasetService;
        this.promptVersionService = promptVersionService;
        this.snapshotService = snapshotService;
    }

    @GetMapping(value = "/{runId}/progress", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter progress(@PathVariable String projectId, @PathVariable String runId,
                               HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        EvalRun run = runService.getByIdAndProjectId(runId, projectId);
        return jobRunner.attachProgressEmitter(runId, run);
    }

    @PostMapping("/{runId}/execute")
    @org.springframework.web.bind.annotation.ResponseStatus(org.springframework.http.HttpStatus.ACCEPTED)
    public void execute(@PathVariable String projectId, @PathVariable String runId,
                        HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        String userId = AuthPrincipal.userId();
        EvalRun run = runService.getByIdAndProjectId(runId, projectId);

        // Idempotent: if already started/terminal, no-op.
        if (!"PENDING".equals(run.getStatus()) && !"QUEUED".equals(run.getStatus())) {
            return;
        }

        List<DatasetItem> datasetItems = datasetService.listItemsByVersionId(projectId, run.getDatasetVersionId());
        if (datasetItems.isEmpty()) throw new IllegalArgumentException("Cannot execute a run with an empty dataset version");
        snapshotService.createSnapshot(runId, projectId);
        var prompt = promptVersionService.getByIdAndProjectId(run.getPromptVersionId(), projectId);
        List<RunItem> items = datasetItems.stream()
                .map(di -> new RunItem(null, runId, di.getId(), di.getInput(), di.getExpectedOutput(), di.getRubric(), Instant.now()))
                .toList();
        List<RunItem> materialized = runService.materializeRunItems(runId, projectId, items);

        jobRunner.startRun(projectId, runId, userId, run.getModelConfigId(), materialized, prompt.getTemplate());
    }

    @PostMapping("/{runId}/cancel")
    public void cancel(@PathVariable String projectId, @PathVariable String runId,
                       HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        jobRunner.cancelRun(runId);
        runService.markCancelled(runId, projectId);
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
