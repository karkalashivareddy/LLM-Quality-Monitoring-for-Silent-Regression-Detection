package com.klef.llmq.backend.api;

import com.klef.llmq.backend.domain.Alert;
import com.klef.llmq.backend.repository.AlertRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.AccessDeniedException;
import java.util.EnumSet;
import com.klef.llmq.backend.domain.Role;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/projects/{projectId}/alerts")
public class AlertController {
    private final AlertRepository alerts;
    private final ProjectMemberRepository members;

    public AlertController(AlertRepository alerts, ProjectMemberRepository members) {
        this.alerts = alerts;
        this.members = members;
    }

    public record AlertResponse(String id, String gatePolicyId, String comparisonReportId,
                                String type, String severity, String message,
                                boolean acknowledged, Instant acknowledgedAt,
                                String acknowledgedBy, Instant createdAt) {}

    @GetMapping
    public Page<AlertResponse> list(@PathVariable String projectId,
                                    @RequestParam(required = false) Boolean acknowledged,
                                    @PageableDefault(size = 20) Pageable pageable,
                                    HttpServletRequest http) {
        requireRole(projectId, http, EnumSet.of(Role.ADMIN, Role.EDITOR, Role.VIEWER));
        if (acknowledged != null) {
            return alerts.findByProjectIdAndAcknowledged(projectId, acknowledged, pageable).map(this::toResponse);
        }
        return alerts.findByProjectId(projectId, pageable).map(this::toResponse);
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