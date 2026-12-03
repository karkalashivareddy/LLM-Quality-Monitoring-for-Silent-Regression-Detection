package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.executor.JobRunner;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/runs")
public class JobRunnerController {
    private final JobRunner jobRunner;
    private final ProjectMemberRepository members;
    private final EvalRunController evalRunController;

    public JobRunnerController(JobRunner jobRunner, ProjectMemberRepository members, EvalRunController evalRunController) {
        this.jobRunner = jobRunner;
        this.members = members;
        this.evalRunController = evalRunController;
    }

    @GetMapping(value = "/{runId}/progress", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter progress(@PathVariable String projectId, @PathVariable String runId,
                               HttpServletRequest http) {
        checkMember(projectId, http);
        // Get items from the run and start the job
        // For now, return an emitter that will be populated when start is called
        SseEmitter emitter = new SseEmitter(3600000L);
        return emitter;
    }

    @PostMapping("/{runId}/execute")
    public SseEmitter execute(@PathVariable String projectId, @PathVariable String runId,
                              HttpServletRequest http) {
        checkMember(projectId, http);
        String userId = AuthPrincipal.userId();

        // Get the run items - in a real implementation, this would come from the database
        // For now, we'll use the EvalRunController's logic
        // This is a simplified version - in production you'd fetch from RunItemRepository
        List<RunItem> items = List.of(); // Would be fetched from database

        return jobRunner.startRun(projectId, runId, userId, items);
    }

    @PostMapping("/{runId}/cancel")
    public void cancel(@PathVariable String projectId, @PathVariable String runId,
                       HttpServletRequest http) {
        checkMember(projectId, http);
        jobRunner.cancelRun(runId);
    }

    private void checkMember(String projectId, HttpServletRequest http) {
        String userId = AuthPrincipal.userId();
        if (members.findByProjectIdAndUserId(projectId, userId).isEmpty()) {
            throw new AccessDeniedException("No project access");
        }
    }
}