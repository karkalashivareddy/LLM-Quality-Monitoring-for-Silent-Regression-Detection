package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.crypto.EncryptionService;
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
    private final EncryptionService encryptionService;

    public ModelConfigService(ModelConfigRepository models, EncryptionService encryptionService) {
        this.models = models;
        this.encryptionService = encryptionService;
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
                              Map<String, Object> parameters, String apiKey) {
        Instant now = Instant.now();
        ModelConfig mc = new ModelConfig(ModelConfig.newId(), projectId, name.trim(),
                provider, model, parameters, encryptionService.encrypt(apiKey), now);
        return models.save(mc);
    }

    @Transactional
    public ModelConfig update(String projectId, String id, String name, String provider, String model,
                              Map<String, Object> parameters, String apiKeyOrNull) {
        ModelConfig existing = getByIdAndProjectId(id, projectId);
        existing.setName(name.trim());
        existing.setProvider(provider);
        existing.setModel(model);
        existing.setParameters(parameters);
        if (apiKeyOrNull != null && !apiKeyOrNull.isBlank()) {
            existing.setEncryptedApiKey(encryptionService.encrypt(apiKeyOrNull));
        }
        existing.touch();
        return models.save(existing);
    }

    @Transactional
    public void delete(String projectId, String id) {
        ModelConfig existing = getByIdAndProjectId(id, projectId);
        models.delete(existing);
    }
}
