package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.ModelConfig;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ModelConfigRepository extends MongoRepository<ModelConfig, String> {
    Page<ModelConfig> findByProjectId(String projectId, Pageable pageable);
    ModelConfig findByProjectIdAndName(String projectId, String name);
    long countByProjectId(String projectId);
}