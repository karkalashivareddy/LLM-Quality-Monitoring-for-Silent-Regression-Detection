package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.TrendPoint;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface TrendPointRepository extends MongoRepository<TrendPoint, String> {
    Page<TrendPoint> findByProjectIdAndMetricName(String projectId, String metricName, Pageable pageable);
    Page<TrendPoint> findByProjectId(String projectId, Pageable pageable);
}