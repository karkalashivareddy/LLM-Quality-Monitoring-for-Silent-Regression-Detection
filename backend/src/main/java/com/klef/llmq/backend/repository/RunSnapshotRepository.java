package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.RunSnapshot;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface RunSnapshotRepository extends MongoRepository<RunSnapshot, String> {
    RunSnapshot findByRunId(String runId);
    RunSnapshot findByRunIdAndProjectId(String runId, String projectId);
    Page<RunSnapshot> findByProjectId(String projectId, Pageable pageable);
}