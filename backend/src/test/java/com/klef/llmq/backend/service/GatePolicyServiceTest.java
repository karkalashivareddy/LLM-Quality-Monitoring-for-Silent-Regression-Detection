package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.api.GatePolicyController;
import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class GatePolicyServiceTest {
    private GatePolicyRepository policies;
    private GatePolicyService service;

    @BeforeEach
    void setUp() {
        policies = mock(GatePolicyRepository.class);
        service = new GatePolicyService(policies);
    }

    @Test
    void createMapsMetricConfigurationAndTrimsPolicyName() {
        when(policies.save(any(GatePolicy.class))).thenAnswer(invocation -> invocation.getArgument(0));
        GatePolicy policy = service.create("p1", " release ", "description", 0.05, 0.8,
                List.of(new GatePolicyController.MetricConfigRequest("accuracy", true, 0.02, true)));

        assertThat(policy.getName()).isEqualTo("release");
        assertThat(policy.getProjectId()).isEqualTo("p1");
        assertThat(policy.isEnabled()).isTrue();
        assertThat(policy.getMetrics()).singleElement().satisfies(metric -> {
            assertThat(metric.getName()).isEqualTo("accuracy");
            assertThat(metric.isBinary()).isTrue();
            assertThat(metric.getTolerance()).isEqualTo(0.02);
            assertThat(metric.isHigherIsBetter()).isTrue();
        });
    }

    @Test
    void updateChecksProjectAndReplacesPolicyConfiguration() {
        GatePolicy existing = policy("g1", "p1");
        when(policies.findById("g1")).thenReturn(Optional.of(existing));
        when(policies.save(existing)).thenReturn(existing);

        GatePolicy updated = service.update("g1", "p1", " updated ", "new", 0.01, 0.95,
                List.of(new GatePolicyController.MetricConfigRequest("latency", false, 10.0, false)));

        assertThat(updated.getName()).isEqualTo("updated");
        assertThat(updated.getAlpha()).isEqualTo(0.01);
        assertThat(updated.getTargetPower()).isEqualTo(0.95);
        assertThat(updated.getMetrics()).singleElement().satisfies(metric -> {
            assertThat(metric.getName()).isEqualTo("latency");
            assertThat(metric.isBinary()).isFalse();
            assertThat(metric.isHigherIsBetter()).isFalse();
        });
        assertThatThrownBy(() -> service.update("g1", "other", "x", null, 0.05, 0.8, List.of()))
                .isInstanceOf(SecurityException.class);
        when(policies.findById("missing")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.update("missing", "p1", "x", null, 0.05, 0.8, List.of()))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void enablingAndDisablingPolicyRequireExistingPolicyInSameProject() {
        GatePolicy existing = policy("g1", "p1");
        when(policies.findById("g1")).thenReturn(Optional.of(existing));
        when(policies.save(existing)).thenReturn(existing);

        assertThat(service.setEnabled("g1", "p1", false).isEnabled()).isFalse();
        assertThat(service.setEnabled("g1", "p1", true).isEnabled()).isTrue();
        assertThatThrownBy(() -> service.setEnabled("g1", "other", false)).isInstanceOf(SecurityException.class);
        when(policies.findById("missing")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.setEnabled("missing", "p1", false)).isInstanceOf(IllegalArgumentException.class);
        verify(policies, times(2)).save(existing);
    }

    @Test
    void rejectsInvalidStatisticalPolicyBoundsAndMetricFamilies() {
        assertThatThrownBy(() -> service.create("p1", "bad", null, Double.NaN, 0.8,
                List.of(new GatePolicyController.MetricConfigRequest("accuracy", true, 0.1, true))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create("p1", "bad", null, 0.05, 1.0, List.of()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create("p1", "bad", null, 0.05, 0.8, List.of(
                new GatePolicyController.MetricConfigRequest("accuracy", true, 0.1, true),
                new GatePolicyController.MetricConfigRequest("accuracy", true, 0.2, true))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.create("p1", "bad", null, 0.05, 0.8,
                List.of(new GatePolicyController.MetricConfigRequest("accuracy", true, 1.1, true))))
                .isInstanceOf(IllegalArgumentException.class);
        verify(policies, never()).save(any());
    }

    private static GatePolicy policy(String id, String projectId) {
        return new GatePolicy(id, projectId, "old", "old", 0.05, 0.8, List.of(), Instant.EPOCH);
    }
}
