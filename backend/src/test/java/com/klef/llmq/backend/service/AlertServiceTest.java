package com.klef.llmq.backend.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.domain.ComparisonReport;
import com.klef.llmq.backend.repository.AlertRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AlertServiceTest {
    private AlertRepository alerts;
    private AlertService service;

    @BeforeEach
    void setUp() {
        alerts = mock(AlertRepository.class);
        service = new AlertService(alerts);
    }

    @Test
    void createsOneAggregateAlertPerComparisonAndPolicy() {
        ComparisonReport report = report("REGRESSION", "gate-1");
        when(alerts.findByComparisonReportIdAndGatePolicyIdAndType("comparison-1", "gate-1", "REGRESSION_DETECTED"))
                .thenReturn(Optional.empty());

        service.generateFromComparison(report);

        org.mockito.ArgumentCaptor<com.klef.llmq.backend.domain.Alert> saved =
                org.mockito.ArgumentCaptor.forClass(com.klef.llmq.backend.domain.Alert.class);
        verify(alerts).save(saved.capture());
        org.assertj.core.api.Assertions.assertThat(saved.getValue().getSeverity()).isEqualTo("CRITICAL");
        org.assertj.core.api.Assertions.assertThat(saved.getValue().getMessage()).contains("quality", "latency");
    }

    @Test
    void doesNotDuplicateAnExistingAlert() {
        when(alerts.findByComparisonReportIdAndGatePolicyIdAndType("comparison-1", "gate-1", "REGRESSION_DETECTED"))
                .thenReturn(Optional.of(new com.klef.llmq.backend.domain.Alert("alert", "project-1", "gate-1",
                        "comparison-1", "REGRESSION_DETECTED", "CRITICAL", "existing", Instant.now())));

        service.generateFromComparison(report("REGRESSION", "gate-1"));

        verify(alerts, never()).save(any());
    }

    @Test
    void passDoesNotCreateAlertAndBuiltInDefaultPolicyDoes() {
        service.generateFromComparison(report("PASS", "gate-1"));
        service.generateFromComparison(report("REGRESSION", null));

        verify(alerts).save(any());
        verify(alerts).findByComparisonReportIdAndGatePolicyIdAndType("comparison-1", null, "REGRESSION_DETECTED");
    }

    private ComparisonReport report(String verdict, String policyId) {
        ComparisonReport.MetricComparison quality = metric("quality", -0.2);
        ComparisonReport.MetricComparison latency = metric("latency", 4.0);
        return new ComparisonReport("comparison-1", "project-1", "base", "candidate", "dataset-v1", policyId,
                verdict, List.of(quality, latency), "Comparison is inconclusive or regressed.", 5, Instant.now());
    }

    private ComparisonReport.MetricComparison metric(String name, double diff) {
        ComparisonReport.MetricComparison metric = new ComparisonReport.MetricComparison();
        metric.setName(name);
        metric.setDiff(diff);
        metric.setPValue(0.01);
        metric.setAdjustedPValue(0.02);
        return metric;
    }
}
