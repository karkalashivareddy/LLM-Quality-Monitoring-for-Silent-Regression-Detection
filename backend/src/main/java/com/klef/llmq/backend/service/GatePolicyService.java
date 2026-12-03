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
        List<GatePolicy.MetricGateConfig> configs = metrics.stream().map(m -> {
            GatePolicy.MetricGateConfig c = new GatePolicy.MetricGateConfig();
            c.setName(m.name());
            c.setBinary(m.binary());
            c.setTolerance(m.tolerance());
            c.setHigherIsBetter(m.higherIsBetter());
            return c;
        }).toList();

        GatePolicy policy = new GatePolicy(GatePolicy.newId(), projectId, name.trim(),
                description, alpha, targetPower, configs, now);
        return gatePolicies.save(policy);
    }
}