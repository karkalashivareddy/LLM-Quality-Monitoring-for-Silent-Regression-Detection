package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.TrendPoint;
import com.klef.llmq.backend.repository.TrendPointRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.AccessDeniedException;
import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/trends")
public class TrendController {
    private final TrendPointRepository trends;
    private final ProjectMemberRepository members;
    private final MongoTemplate mongoTemplate;

    public TrendController(TrendPointRepository trends, ProjectMemberRepository members, MongoTemplate mongoTemplate) {
        this.trends = trends;
        this.members = members;
        this.mongoTemplate = mongoTemplate;
    }

    public record TrendResponse(String id, String metricName, Double value,
                                String runId, Instant recordedAt) {}

    public record TrendMetricResponse(String name, String unit, Boolean higherIsBetter,
                                      String definition) {}

    @GetMapping("/metrics")
    public List<TrendMetricResponse> metrics(@PathVariable String projectId, HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        Query catalogQuery = Query.query(Criteria.where("projectId").is(projectId));
        return mongoTemplate.findDistinct(catalogQuery, "metricName", TrendPoint.class, String.class).stream()
                .filter(name -> name != null && !name.isBlank()).sorted()
                .map(TrendController::metricMetadata).toList();
    }

    private static TrendMetricResponse metricMetadata(String name) {
        return switch (name) {
            case "latency_ms" -> new TrendMetricResponse(name, "ms", false, "Response latency; lower is better.");
            case "token_cost_usd" -> new TrendMetricResponse(name, "USD", false, "Estimated token cost; lower is better.");
            case "exact_match", "contains", "json_schema", "regex", "token_f1" ->
                    new TrendMetricResponse(name, "score (0–1)", true, "Metric score; higher is better.");
            case "length_bounds" -> new TrendMetricResponse(name, "violation (0 or 1)", false,
                    "1 indicates a length violation; lower is better.");
            default -> new TrendMetricResponse(name, null, null,
                    "Unit and direction are not declared by the metric API.");
        };
    }

    @GetMapping
    public Page<TrendResponse> list(@PathVariable String projectId,
                                    @RequestParam(required = false) String metricName,
                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                    @PageableDefault(size = 50, sort = "recordedAt", direction = Sort.Direction.DESC) Pageable pageable,
                                    HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        if (from != null && to != null && from.isAfter(to)) throw new IllegalArgumentException("from must be on or before to");
        if (from != null || to != null) {
            Criteria criteria = Criteria.where("projectId").is(projectId);
            if (metricName != null && !metricName.isBlank()) criteria.and("metricName").is(metricName);
            Criteria dates = criteria.and("recordedAt");
            if (from != null) dates.gte(from.atStartOfDay().toInstant(ZoneOffset.UTC));
            if (to != null) dates.lt(to.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC));
            Query query = Query.query(criteria);
            long total = mongoTemplate.count(query, TrendPoint.class);
            query.with(pageable);
            return new PageImpl<>(mongoTemplate.find(query, TrendPoint.class), pageable, total).map(this::toResponse);
        }
        if (metricName != null) {
            return trends.findByProjectIdAndMetricName(projectId, metricName, pageable).map(this::toResponse);
        }
        return trends.findByProjectId(projectId, pageable).map(this::toResponse);
    }

    private TrendResponse toResponse(TrendPoint t) {
        return new TrendResponse(t.getId(), t.getMetricName(), Double.isFinite(t.getValue()) ? t.getValue() : null,
                t.getRunId(), t.getRecordedAt());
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
