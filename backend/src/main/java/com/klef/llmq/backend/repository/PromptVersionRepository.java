package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.PromptVersion;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface PromptVersionRepository extends MongoRepository<PromptVersion, String> {
    Page<PromptVersion> findByProjectId(String projectId, Pageable pageable);
    PromptVersion findByProjectIdAndName(String projectId, String name);
    long countByProjectId(String projectId);
    Page<PromptVersion> findByProjectIdAndLineageId(String projectId, String lineageId, Pageable pageable);
    PromptVersion findTopByProjectIdAndLineageIdOrderByVersionDesc(String projectId, String lineageId);
}
