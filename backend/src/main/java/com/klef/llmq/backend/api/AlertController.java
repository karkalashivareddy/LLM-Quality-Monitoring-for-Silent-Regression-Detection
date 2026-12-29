package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.Alert;
import com.klef.llmq.backend.repository.AlertRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.http.HttpStatus;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/alerts")
public class AlertController {
    private final AlertRepository alerts;
    private final ProjectMemberRepository members;
    private final MongoTemplate mongoTemplate;

    public AlertController(AlertRepository alerts, ProjectMemberRepository members, MongoTemplate mongoTemplate) {
        this.alerts = alerts;
        this.members = members;
        this.mongoTemplate = mongoTemplate;
    }

    public record AlertResponse(String id, String gatePolicyId, String comparisonReportId,
                                String type, String severity, String message,
                                boolean acknowledged, Instant acknowledgedAt,
                                String acknowledgedBy, Instant createdAt) {}

    @GetMapping
    public Page<AlertResponse> list(@PathVariable String projectId,
                                    @RequestParam(required = false) Boolean acknowledged,
                                    @RequestParam(required = false) String severity,
                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                    @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                    @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
                                    HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        if (from != null && to != null && from.isAfter(to)) throw new IllegalArgumentException("from must be on or before to");
        List<String> severities = severity == null || severity.isBlank() ? List.of() : Arrays.stream(severity.split(","))
                .map(String::trim).filter(value -> !value.isEmpty()).distinct().toList();
        if (severities.stream().anyMatch(value -> !List.of("CRITICAL", "WARNING", "INFO").contains(value))) {
            throw new IllegalArgumentException("Unsupported alert severity");
        }
        if (!severities.isEmpty() || from != null || to != null) {
            Criteria criteria = Criteria.where("projectId").is(projectId);
            if (acknowledged != null) criteria.and("acknowledged").is(acknowledged);
            if (!severities.isEmpty()) criteria.and("severity").in(severities);
            if (from != null || to != null) {
                Criteria dates = criteria.and("createdAt");
                if (from != null) dates.gte(from.atStartOfDay().toInstant(ZoneOffset.UTC));
                if (to != null) dates.lt(to.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC));
            }
            Query query = Query.query(criteria);
            long total = mongoTemplate.count(query, Alert.class);
            query.with(pageable);
            return new PageImpl<>(mongoTemplate.find(query, Alert.class), pageable, total).map(this::toResponse);
        }
        if (acknowledged != null) {
            return alerts.findByProjectIdAndAcknowledged(projectId, acknowledged, pageable).map(this::toResponse);
        }
        return alerts.findByProjectId(projectId, pageable).map(this::toResponse);
    }

    @GetMapping("/{alertId}")
    public AlertResponse get(@PathVariable String projectId, @PathVariable String alertId,
                             HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        Alert alert = alerts.findById(alertId)
                .filter(candidate -> candidate.getProjectId().equals(projectId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Alert not found"));
        return toResponse(alert);
    }

    @PostMapping("/{alertId}/acknowledge")
    public void acknowledge(@PathVariable String projectId, @PathVariable String alertId,
                            HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR));
        Alert alert = alerts.findById(alertId)
                .orElseThrow(() -> new IllegalArgumentException("Alert not found"));
        if (!alert.getProjectId().equals(projectId)) {
            throw new AccessDeniedException("Access denied");
        }
        alert.setAcknowledged(true, AuthPrincipal.userId());
        alerts.save(alert);
    }

    private AlertResponse toResponse(Alert a) {
        return new AlertResponse(a.getId(), a.getGatePolicyId(), a.getComparisonReportId(),
                a.getType(), a.getSeverity(), a.getMessage(),
                a.isAcknowledged(), a.getAcknowledgedAt(), a.getAcknowledgedBy(), a.getCreatedAt());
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
