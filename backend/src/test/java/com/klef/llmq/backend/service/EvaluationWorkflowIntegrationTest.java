package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.klef.llmq.backend.api.GatePolicyController.MetricConfigRequest;
import com.klef.llmq.backend.domain.DatasetItem;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.Project;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.provider.MockProvider;
import com.klef.llmq.backend.executor.JobRunner;
import com.klef.llmq.backend.repository.AlertRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.TrendPointRepository;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
class EvaluationWorkflowIntegrationTest extends AbstractIntegrationTest {
    private static final String MOCK_OUTPUT = "The answer is 42. This is a deterministic response from the mock provider.";

    @Autowired ProjectRepository projects;
    @Autowired ProjectMemberRepository members;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired DatasetService datasets;
    @Autowired PromptVersionService prompts;
    @Autowired ModelConfigService models;
    @Autowired EvalRunService runs;
    @Autowired RunSnapshotService snapshots;
    @Autowired MockProvider mockProvider;
    @Autowired GatePolicyService gates;
    @Autowired AlertRepository alerts;
    @Autowired TrendPointRepository trends;
    @Autowired JobRunner jobRunner;

    @AfterEach
    void restoreMockProvider() {
        mockProvider.setDegraded(false);
    }

    @Test
    void mockEvaluationPersistsSnapshotPairedComparisonAlertAndTrends() throws Exception {
        Instant now = Instant.now();
        String projectId = UUID.randomUUID().toString();
        User user = users.save(new User(User.newId(), "workflow-" + projectId + "@example.com",
                passwordEncoder.encode("password123"), Role.ADMIN, UserStatus.ACTIVE, now));
        projects.save(new Project(projectId, "Workflow " + projectId, "workflow-" + projectId,
                "integration workflow", now));
        members.save(new ProjectMember(ProjectMember.newId(), projectId, user.getId(), Role.ADMIN, now));
        String accessToken = login("workflow-" + projectId + "@example.com");
        var dataset = datasets.create(projectId, "cases", "controlled mock cases");
        var datasetVersion = datasets.createVersion("test-user", projectId, dataset.getId(), "v1", List.of(
                new DatasetItem(null, null, "case one", MOCK_OUTPUT, "match exactly", List.of("a"), now),
                new DatasetItem(null, null, "case two", MOCK_OUTPUT, "match exactly", List.of("b"), now)));
        var prompt = prompts.create(projectId, "baseline", "Answer this: {{input}}", "mock integration prompt");
        var model = models.create(projectId, "mock model", "mock", "mock-model", Map.of(), null);
        var gate = gates.create(projectId, "exact-match gate", "paired exact match",
                0.05, 0.8, List.of(new MetricConfigRequest("exact_match", true, 0.05, true)));

        EvalRun baseline = executeRun(projectId, datasetVersion.getId(), prompt.getId(), model.getId(), accessToken);
        assertThat(snapshots.verifyIntegrity(baseline.getId(), projectId)).isTrue();

        mockProvider.setDegraded(true);
        EvalRun candidate = executeRun(projectId, datasetVersion.getId(), prompt.getId(), model.getId(), accessToken);
        assertThat(snapshots.verifyIntegrity(candidate.getId(), projectId)).isTrue();

        MvcResult comparisonResponse = mvc.perform(post("/api/v1/projects/" + projectId + "/comparisons")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "baselineRunId", baseline.getId(), "candidateRunId", candidate.getId(),
                                "datasetVersionId", datasetVersion.getId(), "gatePolicyId", gate.getId()))))
                .andExpect(status().isCreated())
                .andReturn();
        var report = objectMapper.readTree(comparisonResponse.getResponse().getContentAsString());

        assertThat(report.get("verdict").asText()).isEqualTo("INCONCLUSIVE");
        assertThat(report.get("metrics").get(0).get("name").asText()).isEqualTo("exact_match");
        assertThat(alerts.findByProjectId(projectId, Pageable.unpaged()).getContent()).hasSize(1);
        long trendDeadline = System.nanoTime() + java.time.Duration.ofSeconds(3).toNanos();
        List<?> trendPoints;
        do {
            trendPoints = trends.findByProjectId(projectId, Pageable.unpaged()).getContent();
            if (trendPoints.size() == 4) break;
            Thread.sleep(25);
        } while (System.nanoTime() < trendDeadline);
        assertThat(trendPoints).hasSize(4);
    }

    @Test
    void twoRealMockRunsProduceRegressionComparisonAndAlertThroughApi() throws Exception {
        Instant now = Instant.now();
        String projectId = UUID.randomUUID().toString();
        String email = "regression-" + projectId + "@example.com";
        User user = users.save(new User(User.newId(), email, passwordEncoder.encode("password123"),
                Role.ADMIN, UserStatus.ACTIVE, now));
        projects.save(new Project(projectId, "Regression " + projectId, "regression-" + projectId,
                "integration workflow", now));
        members.save(new ProjectMember(ProjectMember.newId(), projectId, user.getId(), Role.ADMIN, now));
        String accessToken = login(email);
        var dataset = datasets.create(projectId, "cases", "paired regression cases");
        List<DatasetItem> items = new ArrayList<>();
        for (int i = 0; i < 24; i++) {
            items.add(new DatasetItem(null, null, "case " + i, MOCK_OUTPUT, "match exactly", List.of(), now));
        }
        var version = datasets.createVersion("test-user", projectId, dataset.getId(), "v1", items);
        var prompt = prompts.create(projectId, "baseline", "Answer this: {{input}}", "paired prompt");
        var model = models.create(projectId, "mock model", "mock", "mock-model", Map.of(), null);
        var gate = gates.create(projectId, "exact-match gate", "paired exact match", 0.05, 0.8,
                List.of(new MetricConfigRequest("exact_match", true, 0.05, true)));

        EvalRun baseline = executeRun(projectId, version.getId(), prompt.getId(), model.getId(), accessToken);
        mockProvider.setDegraded(true);
        EvalRun candidate = executeRun(projectId, version.getId(), prompt.getId(), model.getId(), accessToken);
        MvcResult comparisonResponse = mvc.perform(post("/api/v1/projects/" + projectId + "/comparisons")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "baselineRunId", baseline.getId(), "candidateRunId", candidate.getId(),
                                "datasetVersionId", version.getId(), "gatePolicyId", gate.getId()))))
                .andExpect(status().isCreated()).andReturn();
        var report = objectMapper.readTree(comparisonResponse.getResponse().getContentAsString());
        assertThat(report.get("verdict").asText()).isEqualTo("REGRESSION");
        assertThat(report.get("metrics").get(0).get("decision").asText()).isEqualTo("REGRESSION");
        MvcResult alertsResponse = mvc.perform(get("/api/v1/projects/" + projectId + "/alerts")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk()).andReturn();
        var alertPage = objectMapper.readTree(alertsResponse.getResponse().getContentAsString());
        assertThat(alertPage.get("content").isEmpty()).isFalse();
        assertThat(alertPage.get("content").get(0).get("type").asText()).isEqualTo("REGRESSION_DETECTED");
    }

    @Test
    void interruptedRunResumesPendingItemsFromItsVerifiedSnapshot() throws Exception {
        String projectId = UUID.randomUUID().toString();
        var dataset = datasets.create(projectId, "recovery", "restart recovery test");
        var version = datasets.createVersion("test-user", projectId, dataset.getId(), "v1", List.of(
                new DatasetItem(null, null, "restart case", MOCK_OUTPUT, "match", List.of(), Instant.now())));
        var prompt = prompts.create(projectId, "recovery prompt", "{{input}}", "recovery");
        var model = models.create(projectId, "recovery mock", "mock", "mock-model", Map.of(), null);
        EvalRun run = runs.create(projectId, version.getId(), prompt.getId(), model.getId());
        snapshots.createSnapshot(run.getId(), projectId);
        List<RunItem> items = List.of(new RunItem(null, run.getId(), "dataset-item-recovery", "restart case",
                MOCK_OUTPUT, "match", Instant.now()));
        runs.materializeRunItems(run.getId(), projectId, items);

        jobRunner.recoverInterruptedRuns();

        long deadline = System.nanoTime() + java.time.Duration.ofSeconds(5).toNanos();
        EvalRun latest;
        do {
            latest = runs.getByIdAndProjectId(run.getId(), projectId);
            if ("COMPLETED".equals(latest.getStatus()) || "FAILED".equals(latest.getStatus())) break;
            Thread.sleep(20);
        } while (System.nanoTime() < deadline);
        assertThat(latest.getStatus()).isEqualTo("COMPLETED");
        assertThat(runs.listItems(projectId, run.getId())).singleElement()
                .extracting(RunItem::getStatus).isEqualTo("COMPLETED");
    }

    @Test
    void simultaneousMaterializationCreatesOneSetOfRunItems() throws Exception {
        String projectId = UUID.randomUUID().toString();
        var dataset = datasets.create(projectId, "concurrent", "materialization race test");
        var version = datasets.createVersion("test-user", projectId, dataset.getId(), "v1", List.of(
                new DatasetItem(null, null, "case", "answer", "match", List.of(), Instant.now())));
        EvalRun run = runs.create(projectId, version.getId(), "prompt-id", "model-id");
        List<RunItem> proposed = List.of(new RunItem(null, run.getId(), "dataset-item-race", "case", "answer", "match", Instant.now()));
        java.util.concurrent.CountDownLatch ready = new java.util.concurrent.CountDownLatch(2);
        java.util.concurrent.CountDownLatch start = new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.ExecutorService callers = java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            var first = callers.submit(() -> { ready.countDown(); start.await(); return runs.materializeRunItems(run.getId(), projectId, proposed); });
            var second = callers.submit(() -> { ready.countDown(); start.await(); return runs.materializeRunItems(run.getId(), projectId, proposed); });
            assertThat(ready.await(5, java.util.concurrent.TimeUnit.SECONDS)).isTrue();
            start.countDown();
            first.get(10, java.util.concurrent.TimeUnit.SECONDS);
            second.get(10, java.util.concurrent.TimeUnit.SECONDS);
        } finally {
            callers.shutdownNow();
        }
        assertThat(runs.listItems(projectId, run.getId())).hasSize(1);
        assertThat(runs.getByIdAndProjectId(run.getId(), projectId).getTotalItems()).isEqualTo(1);
        runs.failRun(run.getId(), projectId);
    }

    private EvalRun executeRun(String projectId, String datasetVersionId, String promptId, String modelId,
                               String accessToken) throws Exception {
        MvcResult createdResponse = mvc.perform(post("/api/v1/projects/" + projectId + "/runs")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "datasetVersionId", datasetVersionId, "promptVersionId", promptId,
                                "modelConfigId", modelId))))
                .andExpect(status().isCreated())
                .andReturn();
        String runId = objectMapper.readTree(createdResponse.getResponse().getContentAsString()).get("id").asText();
        mvc.perform(post("/api/v1/projects/" + projectId + "/runs/" + runId + "/execute")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isAccepted());

        long deadline = System.nanoTime() + java.time.Duration.ofSeconds(10).toNanos();
        EvalRun latest;
        do {
            latest = runs.getByIdAndProjectId(runId, projectId);
            if ("COMPLETED".equals(latest.getStatus()) || "FAILED".equals(latest.getStatus())) break;
            Thread.sleep(25);
        } while (System.nanoTime() < deadline);
        assertThat(latest.getStatus()).as("mock evaluation run should complete").isEqualTo("COMPLETED");
        mvc.perform(get("/api/v1/projects/" + projectId + "/runs/" + runId + "/snapshot")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk());
        assertThat(snapshots.verifyIntegrity(runId, projectId)).isTrue();
        return latest;
    }

    private String login(String email) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "password123"))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
