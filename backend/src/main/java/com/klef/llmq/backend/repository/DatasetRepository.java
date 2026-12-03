package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.Dataset;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface DatasetRepository extends MongoRepository<Dataset, String> {
    Page<Dataset> findByProjectId(String projectId, Pageable pageable);
    Dataset findByProjectIdAndName(String projectId, String name);
    long countByProjectId(String projectId);
}