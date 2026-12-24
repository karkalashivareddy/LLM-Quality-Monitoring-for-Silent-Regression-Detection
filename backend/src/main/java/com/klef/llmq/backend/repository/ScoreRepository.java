package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.Score;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ScoreRepository extends MongoRepository<Score, String> {
    Page<Score> findByRunItemId(String runItemId, Pageable pageable);
    Score findByRunItemIdAndMetricName(String runItemId, String metricName);
    List<Score> findByRunItemId(String runItemId);
    List<Score> findByRunItemIdIn(List<String> runItemIds);
}
