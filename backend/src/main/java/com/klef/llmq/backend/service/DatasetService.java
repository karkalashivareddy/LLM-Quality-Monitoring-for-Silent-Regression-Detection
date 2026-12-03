package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.Dataset;
import com.klef.llmq.backend.domain.DatasetItem;
import com.klef.llmq.backend.domain.DatasetVersion;
import com.klef.llmq.backend.repository.DatasetItemRepository;
import com.klef.llmq.backend.repository.DatasetRepository;
import com.klef.llmq.backend.repository.DatasetVersionRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DatasetService {
    private final DatasetRepository datasets;
    private final DatasetVersionRepository versions;
    private final DatasetItemRepository items;

    public DatasetService(DatasetRepository datasets, DatasetVersionRepository versions, DatasetItemRepository items) {
        this.datasets = datasets;
        this.versions = versions;
        this.items = items;
    }

    public Page<Dataset> findByProjectId(String projectId, Pageable pageable) {
        return datasets.findByProjectId(projectId, pageable);
    }

    public Dataset getByIdAndProjectId(String id, String projectId) {
        Dataset dataset = datasets.findById(id).orElseThrow(() -> new IllegalArgumentException("Dataset not found"));
        if (!dataset.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to dataset");
        }
        return dataset;
    }

    @Transactional
    public Dataset create(String projectId, String name, String description) {
        Instant now = Instant.now();
        Dataset dataset = new Dataset(Dataset.newId(), projectId, name.trim(), description, now);
        return datasets.save(dataset);
    }

    @Transactional
    public DatasetVersion createVersion(String userId, String projectId, String datasetId, String description,
                                        List<DatasetItem> itemsList) {
        Dataset dataset = getByIdAndProjectId(datasetId, projectId);
        long count = versions.countByDatasetId(datasetId);
        int version = (int) count + 1;

        Instant now = Instant.now();
        DatasetVersion dv = new DatasetVersion(DatasetVersion.newId(), datasetId, version, description,
                itemsList.size(), computeHash(itemsList), now);
        versions.save(dv);

        for (DatasetItem item : itemsList) {
            item = new DatasetItem(DatasetItem.newId(), dv.getId(), item.getInput(), item.getExpectedOutput(),
                    item.getRubric(), item.getTags(), now);
            items.save(item);
        }

        return dv;
    }

    public Page<DatasetVersion> findVersions(String projectId, String datasetId, Pageable pageable) {
        getByIdAndProjectId(datasetId, projectId);
        return versions.findByDatasetId(datasetId, pageable);
    }

    public DatasetVersion getVersion(String projectId, String datasetId, int version) {
        getByIdAndProjectId(datasetId, projectId);
        DatasetVersion dv = versions.findByDatasetIdAndVersion(datasetId, version);
        if (dv == null) {
            throw new IllegalArgumentException("Dataset version not found");
        }
        return dv;
    }

    public Page<DatasetItem> findItems(String projectId, String datasetId, int version, Pageable pageable) {
        DatasetVersion dv = getVersion(projectId, datasetId, version);
        return items.findByDatasetVersionId(dv.getId(), pageable);
    }

    @Transactional
    public void lockVersion(String projectId, String datasetId, int version) {
        DatasetVersion dv = getVersion(projectId, datasetId, version);
        dv.setLocked(true);
        versions.save(dv);
    }

    private String computeHash(List<DatasetItem> itemsList) {
        StringBuilder sb = new StringBuilder();
        for (DatasetItem item : itemsList) {
            sb.append(item.getInput()).append("|").append(item.getExpectedOutput()).append("|");
        }
        return String.valueOf(sb.toString().hashCode());
    }
}