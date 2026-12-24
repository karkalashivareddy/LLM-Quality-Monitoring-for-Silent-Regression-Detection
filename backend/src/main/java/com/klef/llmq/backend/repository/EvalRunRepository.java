package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.EvalRun;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface EvalRunRepository extends MongoRepository<EvalRun, String> {
    Page<EvalRun> findByProjectId(String projectId, Pageable pageable);
    Page<EvalRun> findByProjectIdAndStatus(String projectId, String status, Pageable pageable);
    Page<EvalRun> findByStatus(String status, Pageable pageable);
    long countByProjectId(String projectId);
}
