package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.Alert;
import com.klef.llmq.backend.domain.ComparisonReport;
import com.klef.llmq.backend.repository.AlertRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class AlertService {
    private final AlertRepository alerts;

    public AlertService(AlertRepository alerts) {
        this.alerts = alerts;
    }

    @Transactional
    public void generateFromComparison(ComparisonReport report) {
        String verdict = report.getVerdict();
        if (!List.of("REGRESSION", "INCONCLUSIVE", "IMPROVEMENT").contains(verdict)) {
            return;
        }

        String gatePolicyId = report.getGatePolicyId();
        if (gatePolicyId == null) {
            return;
        }

        String type = mapVerdictToType(verdict);
        if (type == null || alerts.findByComparisonReportIdAndGatePolicyIdAndType(report.getId(), gatePolicyId, type).isPresent()) return;

        String affectedMetrics = report.getMetrics().stream()
                .map(ComparisonReport.MetricComparison::getName)
                .distinct()
                .sorted()
                .reduce((left, right) -> left + ", " + right)
                .orElse("none");
        String message = report.getSummary() + " Metrics evaluated: " + affectedMetrics + ".";
        Alert alert = new Alert(Alert.newId(), report.getProjectId(), gatePolicyId, report.getId(),
                type, mapTypeToSeverity(type), message, Instant.now());
        alerts.save(alert);
    }

    private String mapVerdictToType(String verdict) {
        return switch (verdict) {
            case "REGRESSION" -> "REGRESSION_DETECTED";
            case "INCONCLUSIVE" -> "INCONCLUSIVE";
            case "IMPROVEMENT" -> "IMPROVEMENT";
            default -> null;
        };
    }

    private String mapTypeToSeverity(String type) {
        return switch (type) {
            case "REGRESSION_DETECTED" -> "CRITICAL";
            case "INCONCLUSIVE" -> "WARNING";
            case "IMPROVEMENT" -> "INFO";
            default -> "INFO";
        };
    }

    @Transactional
    public void acknowledge(String alertId, String userId) {
        Alert alert = alerts.findById(alertId)
                .orElseThrow(() -> new IllegalArgumentException("Alert not found"));
        alert.setAcknowledged(true, userId);
        alerts.save(alert);
    }

    public Page<Alert> list(String projectId, Boolean acknowledged, Pageable pageable) {
        if (acknowledged != null) {
            return alerts.findByProjectIdAndAcknowledged(projectId, acknowledged, pageable);
        }
        return alerts.findByProjectId(projectId, pageable);
    }
}
