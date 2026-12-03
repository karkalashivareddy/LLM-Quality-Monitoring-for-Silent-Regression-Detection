package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.DatasetItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface DatasetItemRepository extends MongoRepository<DatasetItem, String> {
    Page<DatasetItem> findByDatasetVersionId(String datasetVersionId, Pageable pageable);
    long countByDatasetVersionId(String datasetVersionId);
}