package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.DatasetVersion;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface DatasetVersionRepository extends MongoRepository<DatasetVersion, String> {
    Page<DatasetVersion> findByDatasetId(String datasetId, Pageable pageable);
    DatasetVersion findByDatasetIdAndVersion(String datasetId, int version);
    long countByDatasetId(String datasetId);
    DatasetVersion findTopByDatasetIdOrderByVersionDesc(String datasetId);
}