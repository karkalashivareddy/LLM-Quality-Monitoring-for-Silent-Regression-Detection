package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.Dataset;
import com.klef.llmq.backend.domain.DatasetItem;
import com.klef.llmq.backend.domain.DatasetVersion;
import com.klef.llmq.backend.repository.DatasetItemRepository;
import com.klef.llmq.backend.repository.DatasetRepository;
import com.klef.llmq.backend.repository.DatasetVersionRepository;
import java.time.Instant;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.List;
import java.util.Comparator;
import java.util.HexFormat;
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
        if (itemsList == null || itemsList.isEmpty()) {
            throw new IllegalArgumentException("Dataset versions must contain at least one item");
        }
        if (itemsList.size() > 5_000) throw new IllegalArgumentException("Dataset versions cannot exceed 5,000 items");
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
        verifyVersionIntegrity(dv);
        return dv;
    }

    public Page<DatasetItem> findItems(String projectId, String datasetId, int version, Pageable pageable) {
        DatasetVersion dv = getVersion(projectId, datasetId, version);
        return items.findByDatasetVersionId(dv.getId(), pageable);
    }

    public List<DatasetItem> listItemsByVersionId(String projectId, String datasetVersionId) {
        DatasetVersion dv = versions.findById(datasetVersionId)
                .orElseThrow(() -> new IllegalArgumentException("Dataset version not found"));
        // enforce project ownership
        getByIdAndProjectId(dv.getDatasetId(), projectId);
        verifyVersionIntegrity(dv);
        return items.findByDatasetVersionId(datasetVersionId, Pageable.unpaged()).getContent();
    }

    public void validateVersionForProject(String projectId, String datasetVersionId) {
        DatasetVersion dv = versions.findById(datasetVersionId)
                .orElseThrow(() -> new IllegalArgumentException("Dataset version not found"));
        getByIdAndProjectId(dv.getDatasetId(), projectId);
        verifyVersionIntegrity(dv);
    }

    @Transactional
    public void lockVersion(String projectId, String datasetId, int version) {
        DatasetVersion dv = getVersion(projectId, datasetId, version);
        dv.setLocked(true);
        versions.save(dv);
    }

    @Transactional
    public void deleteDataset(String projectId, String datasetId) {
        Dataset dataset = getByIdAndProjectId(datasetId, projectId);
        for (DatasetVersion v : versions.findByDatasetId(datasetId, Pageable.unpaged()).getContent()) {
            items.deleteAll(items.findByDatasetVersionId(v.getId(), Pageable.unpaged()).getContent());
            versions.delete(v);
        }
        datasets.delete(dataset);
    }

    private String computeHash(List<DatasetItem> itemsList) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            digest.update(ByteBuffer.allocate(Integer.BYTES).putInt(itemsList.size()).array());
            List<DatasetItem> canonicalItems = itemsList.stream()
                    .sorted(Comparator.comparing(this::canonicalSortKey))
                    .toList();
            for (DatasetItem item : canonicalItems) {
                updateField(digest, item.getInput());
                updateField(digest, item.getExpectedOutput());
                updateField(digest, item.getRubric());
                List<String> tags = item.getTags() == null ? List.of() : item.getTags().stream().sorted().toList();
                digest.update(ByteBuffer.allocate(Integer.BYTES).putInt(tags.size()).array());
                for (String tag : tags) updateField(digest, tag);
            }
            return HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    private void updateField(MessageDigest digest, String value) {
        if (value == null) {
            digest.update(ByteBuffer.allocate(Integer.BYTES).putInt(-1).array());
            return;
        }
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        digest.update(ByteBuffer.allocate(Integer.BYTES).putInt(bytes.length).array());
        digest.update(bytes);
    }

    private String canonicalSortKey(DatasetItem item) {
        List<String> fields = new java.util.ArrayList<>();
        fields.add(item.getInput());
        fields.add(item.getExpectedOutput());
        fields.add(item.getRubric());
        if (item.getTags() != null) fields.addAll(item.getTags().stream().sorted().toList());
        StringBuilder key = new StringBuilder();
        for (String field : fields) {
            if (field == null) key.append("-1:");
            else key.append(field.getBytes(StandardCharsets.UTF_8).length).append(':').append(field);
        }
        return key.toString();
    }

    private void verifyVersionIntegrity(DatasetVersion version) {
        List<DatasetItem> versionItems = items.findByDatasetVersionId(version.getId(), Pageable.unpaged()).getContent();
        if (versionItems.size() != version.getItemCount() || !computeHash(versionItems).equals(version.getContentHash())) {
            throw new IllegalStateException("Dataset version integrity check failed");
        }
    }
}
