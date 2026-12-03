package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.ComparisonReport;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ComparisonReportRepository extends MongoRepository<ComparisonReport, String> {
    Page<ComparisonReport> findByProjectId(String projectId, Pageable pageable);
    long countByProjectId(String projectId);
}