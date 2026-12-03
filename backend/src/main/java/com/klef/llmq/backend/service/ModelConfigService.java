package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.repository.ModelConfigRepository;
import java.time.Instant;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ModelConfigService {
    private final ModelConfigRepository models;

    public ModelConfigService(ModelConfigRepository models) {
        this.models = models;
    }

    public Page<ModelConfig> findByProjectId(String projectId, Pageable pageable) {
        return models.findByProjectId(projectId, pageable);
    }

    public ModelConfig getByIdAndProjectId(String id, String projectId) {
        ModelConfig model = models.findById(id).orElseThrow(() -> new IllegalArgumentException("Model config not found"));
        if (!model.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to model config");
        }
        return model;
    }

    @Transactional
    public ModelConfig create(String projectId, String name, String provider, String model,
                              Map<String, Object> parameters, String encryptedApiKey) {
        Instant now = Instant.now();
        ModelConfig mc = new ModelConfig(ModelConfig.newId(), projectId, name.trim(),
                provider, model, parameters, encryptedApiKey, now);
        return models.save(mc);
    }
}