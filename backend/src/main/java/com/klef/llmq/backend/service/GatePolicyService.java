package com.klef.llmq.backend.service;

import com.klef.llmq.backend.api.GatePolicyController;
import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import java.time.Instant;
import java.util.List;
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
        return metrics.stream().map(m -> {
            GatePolicy.MetricGateConfig c = new GatePolicy.MetricGateConfig();
            c.setName(m.name());
            c.setBinary(m.binary());
            c.setTolerance(m.tolerance());
            c.setHigherIsBetter(m.higherIsBetter());
            return c;
        }).toList();
    }
}
