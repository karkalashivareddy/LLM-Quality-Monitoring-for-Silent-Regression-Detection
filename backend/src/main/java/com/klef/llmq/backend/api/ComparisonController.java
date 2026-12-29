package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.ComparisonReport;
import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.repository.ComparisonReportRepository;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.repository.ScoreRepository;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.domain.Score;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.ComparisonService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Comparator;
import java.util.ArrayList;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/comparisons")
public class ComparisonController {
    private final ComparisonService comparisonService;
    private final ComparisonReportRepository reports;
    private final GatePolicyRepository gatePolicies;
    private final ProjectMemberRepository members;
    private final RunItemRepository runItems;
    private final ScoreRepository scores;
    private final EvalRunRepository runs;

    public ComparisonController(ComparisonService comparisonService,
                                ComparisonReportRepository reports,
                                GatePolicyRepository gatePolicies,
                                ProjectMemberRepository members,
                                RunItemRepository runItems,
                                ScoreRepository scores, EvalRunRepository runs) {
        this.comparisonService = comparisonService;
        this.reports = reports;
        this.gatePolicies = gatePolicies;
        this.members = members;
        this.runItems = runItems;
        this.scores = scores;
        this.runs = runs;
    }

    public record CreateComparisonRequest(@NotBlank String baselineRunId,
                                          @NotBlank String candidateRunId,
                                          @NotBlank String datasetVersionId,
                                          String gatePolicyId) {}
    public record ComparisonResponse(String id, String baselineRunId, String candidateRunId,
                                     String datasetVersionId, String verdict,
                                     List<MetricComparisonResponse> metrics,
                                     String summary, int samplesNeeded, Instant createdAt) {}
    public record MetricComparisonResponse(String name, boolean isBinary, double baselineValue,
                                           double candidateValue, double diff, double pValue,
                                           double ciLower, double ciUpper, double adjustedPValue,
                                           boolean significant, boolean practicallySignificant,
                                           Integer sampleCount, Double tolerance, Boolean higherIsBetter,
                                           String testMethod, String intervalMethod, String correctionMethod,
                                           String decision,
                                           String details) {}
    public record PairedEvidenceItem(String datasetItemId, String input, Double baseline,
                                     Double candidate) {}
    public record PairedEvidenceResponse(String metricName, long totalMatched,
                                         long missingBaseline, long missingCandidate,
                                         long invalidValues, List<PairedEvidenceItem> items,
                                         int page, int size) {}

    @GetMapping("/{comparisonId}/evidence")
    public PairedEvidenceResponse evidence(@PathVariable String projectId, @PathVariable String comparisonId,
                                           @org.springframework.web.bind.annotation.RequestParam String metricName,
                                           @org.springframework.web.bind.annotation.RequestParam(defaultValue = "0") int page,
                                           @org.springframework.web.bind.annotation.RequestParam(defaultValue = "10") int size,
                                           HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        if (page < 0 || size < 1 || size > 100) throw new IllegalArgumentException("Invalid evidence page");
        ComparisonReport report = reports.findById(comparisonId)
                .orElseThrow(() -> new IllegalArgumentException("Comparison not found"));
        if (!report.getProjectId().equals(projectId)) throw new AccessDeniedException("Access denied");
        if (report.getMetrics().stream().noneMatch(metric -> metricName.equals(metric.getName()))) {
            throw new IllegalArgumentException("Metric is not part of this comparison");
        }
        EvalRun baselineRun = runs.findById(report.getBaselineRunId())
                .orElseThrow(() -> new IllegalArgumentException("Baseline run not found"));
        EvalRun candidateRun = runs.findById(report.getCandidateRunId())
                .orElseThrow(() -> new IllegalArgumentException("Candidate run not found"));
        if (!projectId.equals(baselineRun.getProjectId()) || !projectId.equals(candidateRun.getProjectId())
                || !report.getDatasetVersionId().equals(baselineRun.getDatasetVersionId())
                || !report.getDatasetVersionId().equals(candidateRun.getDatasetVersionId())) {
            throw new AccessDeniedException("Comparison run scope mismatch");
        }
        List<RunItem> baselineItems = runItems.findByRunId(report.getBaselineRunId());
        List<RunItem> candidateItems = runItems.findByRunId(report.getCandidateRunId());
        Map<String, RunItem> baselineByDatasetId = new HashMap<>();
        Map<String, RunItem> candidateByDatasetId = new HashMap<>();
        java.util.Set<String> baselineDuplicates = new java.util.HashSet<>(), candidateDuplicates = new java.util.HashSet<>();
        long invalidIdentity = 0;
        for (RunItem item : baselineItems) if (item.getDatasetItemId() == null || item.getDatasetItemId().isBlank()) invalidIdentity++; else if (baselineByDatasetId.putIfAbsent(item.getDatasetItemId(), item) != null) baselineDuplicates.add(item.getDatasetItemId());
        for (RunItem item : candidateItems) if (item.getDatasetItemId() == null || item.getDatasetItemId().isBlank()) invalidIdentity++; else if (candidateByDatasetId.putIfAbsent(item.getDatasetItemId(), item) != null) candidateDuplicates.add(item.getDatasetItemId());
        java.util.Set<String> duplicateIds = new java.util.HashSet<>(baselineDuplicates); duplicateIds.addAll(candidateDuplicates);
        List<String> commonIds = baselineByDatasetId.keySet().stream().filter(candidateByDatasetId::containsKey).filter(id -> !duplicateIds.contains(id)).sorted().toList();
        List<String> runItemIds = new ArrayList<>();
        commonIds.forEach(id -> { runItemIds.add(baselineByDatasetId.get(id).getId()); runItemIds.add(candidateByDatasetId.get(id).getId()); });
        Map<String, Double> valueByItem = new HashMap<>();
        java.util.Set<String> duplicateScores = new java.util.HashSet<>();
        for (Score score : scores.findByRunItemIdIn(runItemIds)) if (metricName.equals(score.getMetricName()) && valueByItem.putIfAbsent(score.getRunItemId(), score.getValue()) != null) duplicateScores.add(score.getRunItemId());
        List<PairedEvidenceItem> matched = new ArrayList<>();
        long invalid = duplicateIds.size() + invalidIdentity;
        for (String id : commonIds) {
            RunItem b = baselineByDatasetId.get(id), c = candidateByDatasetId.get(id);
            Double bv = valueByItem.get(b.getId()), cv = valueByItem.get(c.getId());
            if (bv == null || cv == null || !Double.isFinite(bv) || !Double.isFinite(cv)
                    || duplicateScores.contains(b.getId()) || duplicateScores.contains(c.getId())) { invalid++; continue; }
            matched.add(new PairedEvidenceItem(id, c.getInput(), bv, cv));
        }
        int start = (int) Math.min((long) page * size, matched.size());
        int end = Math.min(start + size, matched.size());
        return new PairedEvidenceResponse(metricName, matched.size(),
                Math.max(0, candidateByDatasetId.size() - commonIds.size() - duplicateIds.stream().filter(candidateByDatasetId::containsKey).count()),
                Math.max(0, baselineByDatasetId.size() - commonIds.size() - duplicateIds.stream().filter(baselineByDatasetId::containsKey).count()), invalid,
                matched.subList(start, end), page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ComparisonResponse compare(@PathVariable String projectId, @Valid @RequestBody CreateComparisonRequest req,
                                      HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        ComparisonReport report = comparisonService.compare(projectId, req.baselineRunId(), req.candidateRunId(),
                req.datasetVersionId(), req.gatePolicyId());
        return toResponse(report);
    }

    @GetMapping
    public Page<ComparisonResponse> list(@PathVariable String projectId, @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
                                         HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        return reports.findByProjectId(projectId, pageable).map(this::toResponse);
    }

    @GetMapping("/{comparisonId}")
    public ComparisonResponse get(@PathVariable String projectId, @PathVariable String comparisonId,
                                  HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        ComparisonReport report = reports.findById(comparisonId)
                .orElseThrow(() -> new IllegalArgumentException("Comparison not found"));
        if (!report.getProjectId().equals(projectId)) {
            throw new AccessDeniedException("Access denied");
        }
        return toResponse(report);
    }

    private ComparisonResponse toResponse(ComparisonReport r) {
        return new ComparisonResponse(r.getId(), r.getBaselineRunId(), r.getCandidateRunId(),
                r.getDatasetVersionId(), r.getVerdict(),
                r.getMetrics().stream().map(this::toMetricResponse).toList(),
                r.getSummary(), r.getSamplesNeeded(), r.getCreatedAt());
    }

    private MetricComparisonResponse toMetricResponse(ComparisonReport.MetricComparison m) {
        return new MetricComparisonResponse(m.getName(), m.isBinary(), m.getBaselineValue(),
                m.getCandidateValue(), m.getDiff(), m.getPValue(), m.getCiLower(), m.getCiUpper(),
                m.getAdjustedPValue(), m.isSignificant(), m.isPracticallySignificant(), m.getSampleCount(),
                m.getTolerance(), m.getHigherIsBetter(), m.getTestMethod(), m.getIntervalMethod(),
                m.getCorrectionMethod(), m.getDecision(), m.getDetails());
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
