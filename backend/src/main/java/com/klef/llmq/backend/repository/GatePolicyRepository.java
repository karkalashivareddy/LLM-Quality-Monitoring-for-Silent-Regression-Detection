package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.GatePolicy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface GatePolicyRepository extends MongoRepository<GatePolicy, String> {
    Page<GatePolicy> findByProjectId(String projectId, Pageable pageable);
    GatePolicy findByProjectIdAndName(String projectId, String name);
    long countByProjectId(String projectId);
}