package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.crypto.EncryptionService;
import com.klef.llmq.backend.repository.ModelConfigRepository;
import java.time.Instant;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.Set;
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
                provider, model, sanitizeParameters(parameters, provider), encryptionService.encrypt(apiKey), now);
        return models.save(mc);
    }

    @Transactional
    public ModelConfig update(String projectId, String id, String name, String provider, String model,
                              Map<String, Object> parameters, String apiKeyOrNull) {
        ModelConfig existing = getByIdAndProjectId(id, projectId);
        existing.setName(name.trim());
        existing.setProvider(provider);
        existing.setModel(model);
        existing.setParameters(sanitizeParameters(parameters, provider));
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

    private Map<String, Object> sanitizeParameters(Map<String, Object> parameters, String provider) {
        if (parameters == null || parameters.isEmpty()) return Map.of();
        if (parameters.size() > 16) throw new IllegalArgumentException("At most 16 model parameters are allowed");
        Set<String> allowed = Set.of("temperature", "maxTokens", "max_tokens", "baseUrl", "base_url", "top_p");
        Map<String, Object> safe = new LinkedHashMap<>();
        for (Map.Entry<String, Object> entry : parameters.entrySet()) {
            String key = entry.getKey();
            Object value = entry.getValue();
            if ("mockDegraded".equals(key)) {
                if (!"mock".equalsIgnoreCase(provider) || !(value instanceof Boolean)) {
                    throw new IllegalArgumentException("mockDegraded is supported only as a boolean for the mock provider");
                }
                safe.put(key, value);
                continue;
            }
            if (!allowed.contains(key)) throw new IllegalArgumentException("Unsupported model parameter: " + key);
            if (key.equals("baseUrl") || key.equals("base_url")) {
                if (!(value instanceof String url) || url.length() > 2048) throw new IllegalArgumentException("Invalid provider base URL");
                safe.put(key, url);
            } else {
                if (!(value instanceof Number number) || !Double.isFinite(number.doubleValue())) {
                    throw new IllegalArgumentException("Model parameter must be a finite number: " + key);
                }
                double numeric = number.doubleValue();
                if (key.equals("temperature") && (numeric < 0 || numeric > 2)) throw new IllegalArgumentException("Temperature must be between 0 and 2");
                if (key.equals("top_p") && (numeric < 0 || numeric > 1)) throw new IllegalArgumentException("top_p must be between 0 and 1");
                if ((key.equals("maxTokens") || key.equals("max_tokens")) && (numeric < 1 || numeric > 32_768 || numeric != Math.rint(numeric))) {
                    throw new IllegalArgumentException("Maximum tokens must be an integer between 1 and 32768");
                }
                safe.put(key, value);
            }
        }
        return Map.copyOf(safe);
    }
}
