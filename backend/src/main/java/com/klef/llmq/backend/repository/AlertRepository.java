package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.Alert;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface AlertRepository extends MongoRepository<Alert, String> {
    Page<Alert> findByProjectId(String projectId, Pageable pageable);
    Page<Alert> findByProjectIdAndAcknowledged(String projectId, boolean acknowledged, Pageable pageable);
    long countByProjectIdAndAcknowledged(String projectId, boolean acknowledged);
    Optional<Alert> findByComparisonReportIdAndGatePolicyIdAndType(String comparisonReportId, String gatePolicyId, String type);
}