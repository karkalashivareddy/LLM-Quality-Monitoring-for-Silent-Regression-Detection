package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.ComparisonReport;
import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.repository.ComparisonReportRepository;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.ComparisonService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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

    public ComparisonController(ComparisonService comparisonService,
                                ComparisonReportRepository reports,
                                GatePolicyRepository gatePolicies,
                                ProjectMemberRepository members) {
        this.comparisonService = comparisonService;
        this.reports = reports;
        this.gatePolicies = gatePolicies;
        this.members = members;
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
    public Page<ComparisonResponse> list(@PathVariable String projectId, @PageableDefault(size = 20) Pageable pageable,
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
