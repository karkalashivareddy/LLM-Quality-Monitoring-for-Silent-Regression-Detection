package com.klef.llmq.backend.service;

import com.klef.llmq.backend.api.GatePolicyController;
import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import java.time.Instant;
import java.util.List;
import java.util.HashSet;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GatePolicyService {
    private final GatePolicyRepository gatePolicies;

    public GatePolicyService(GatePolicyRepository gatePolicies) {
        this.gatePolicies = gatePolicies;
    }

    @Transactional
    public GatePolicy create(String projectId, String name, String description,
                             double alpha, double targetPower, List<GatePolicyController.MetricConfigRequest> metrics) {
        validatePolicy(alpha, targetPower);
        Instant now = Instant.now();
        List<GatePolicy.MetricGateConfig> configs = toConfigs(metrics);
        GatePolicy policy = new GatePolicy(GatePolicy.newId(), projectId, name.trim(),
                description, alpha, targetPower, configs, now);
        return gatePolicies.save(policy);
    }

    @Transactional
    public GatePolicy update(String gateId, String projectId, String name, String description,
                             double alpha, double targetPower, List<GatePolicyController.MetricConfigRequest> metrics) {
        GatePolicy policy = gatePolicies.findById(gateId)
                .orElseThrow(() -> new IllegalArgumentException("Gate policy not found"));
        if (!policy.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to gate policy");
        }
        validatePolicy(alpha, targetPower);
        policy.setName(name.trim());
        policy.setDescription(description);
        policy.setAlpha(alpha);
        policy.setTargetPower(targetPower);
        policy.setMetrics(toConfigs(metrics));
        return gatePolicies.save(policy);
    }

    @Transactional
    public GatePolicy setEnabled(String gateId, String projectId, boolean enabled) {
        GatePolicy policy = gatePolicies.findById(gateId)
                .orElseThrow(() -> new IllegalArgumentException("Gate policy not found"));
        if (!policy.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to gate policy");
        }
        policy.setEnabled(enabled);
        return gatePolicies.save(policy);
    }

    private List<GatePolicy.MetricGateConfig> toConfigs(List<GatePolicyController.MetricConfigRequest> metrics) {
        if (metrics == null || metrics.isEmpty() || metrics.size() > 64) {
            throw new IllegalArgumentException("A gate must configure between 1 and 64 metrics");
        }
        Set<String> names = new HashSet<>();
        return metrics.stream().map(m -> {
            if (m == null || m.name() == null || m.name().isBlank() || m.name().length() > 100) {
                throw new IllegalArgumentException("Metric names must be non-empty and at most 100 characters");
            }
            if (!names.add(m.name().trim())) throw new IllegalArgumentException("Metric names must be unique");
            if (!Double.isFinite(m.tolerance()) || m.tolerance() < 0 || (m.binary() && m.tolerance() > 1)) {
                throw new IllegalArgumentException("Metric tolerance is outside its valid range");
            }
            GatePolicy.MetricGateConfig c = new GatePolicy.MetricGateConfig();
            c.setName(m.name().trim());
            c.setBinary(m.binary());
            c.setTolerance(m.tolerance());
            c.setHigherIsBetter(m.higherIsBetter());
            return c;
        }).toList();
    }

    private void validatePolicy(double alpha, double targetPower) {
        if (!Double.isFinite(alpha) || alpha <= 0 || alpha >= 1) throw new IllegalArgumentException("Alpha must be between 0 and 1");
        if (!Double.isFinite(targetPower) || targetPower <= 0 || targetPower >= 1) throw new IllegalArgumentException("Target power must be between 0 and 1");
    }
}
