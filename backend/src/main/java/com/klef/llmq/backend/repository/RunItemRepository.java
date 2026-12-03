package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.RunItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface RunItemRepository extends MongoRepository<RunItem, String> {
    Page<RunItem> findByRunId(String runId, Pageable pageable);
    List<RunItem> findByRunId(String runId);
    long countByRunId(String runId);
}