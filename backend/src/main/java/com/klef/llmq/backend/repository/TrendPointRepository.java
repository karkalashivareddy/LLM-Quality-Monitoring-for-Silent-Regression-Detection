package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.TrendPoint;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.Aggregation;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.time.Instant;
import java.util.List;

public interface TrendPointRepository extends MongoRepository<TrendPoint, String> {
    Page<TrendPoint> findByProjectIdAndMetricName(String projectId, String metricName, Pageable pageable);
    Page<TrendPoint> findByProjectId(String projectId, Pageable pageable);

    List<TrendPoint> findByProjectIdAndMetricNameAndRecordedAtBetween(
            String projectId, String metricName, Instant start, Instant end);

    @Aggregation(pipeline = {
        "{ $match: { projectId: ?0, metricName: ?1, recordedAt: { $gte: ?2, $lte: ?3 } } }",
        "{ $group: { _id: { $dateTrunc: { date: \"$recordedAt\", unit: ?4 } }, avgValue: { $avg: \"$value\" }, count: { $sum: 1 } } }",
        "{ $sort: { \"_id\": 1 } }"
    })
    List<TrendBucket> getTimeBucketedAverages(String projectId, String metricName, Instant start, Instant end, String bucketUnit);

    @Aggregation(pipeline = {
        "{ $match: { projectId: ?0 } }",
        "{ $group: { _id: \"$metricName\" } }",
        "{ $project: { metricName: \"$_id\" } }"
    })
    List<String> findDistinctMetricNamesByProjectId(String projectId);

    record TrendBucket(Instant timestamp, double avgValue, long count) {}
}
