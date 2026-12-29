package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.Dataset;
import com.klef.llmq.backend.domain.DatasetItem;
import com.klef.llmq.backend.domain.DatasetVersion;
import com.klef.llmq.backend.repository.DatasetItemRepository;
import com.klef.llmq.backend.repository.DatasetRepository;
import com.klef.llmq.backend.repository.DatasetVersionRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

class DatasetServiceLifecycleTest {
    private DatasetRepository datasets;
    private DatasetVersionRepository versions;
    private DatasetItemRepository items;
    private DatasetService service;

    @BeforeEach
    void setUp() {
        datasets = mock(DatasetRepository.class);
        versions = mock(DatasetVersionRepository.class);
        items = mock(DatasetItemRepository.class);
        service = new DatasetService(datasets, versions, items);
    }

    @Test
    void versionsCanBeListedLoadedLockedAndUsedToListItems() {
        Dataset dataset = dataset();
        when(datasets.findByIdAndProjectId(dataset.getId(), "p1")).thenReturn(Optional.of(dataset));
        when(versions.findByDatasetId(dataset.getId(), PageRequest.of(0, 10))).thenReturn(new PageImpl<>(List.of(version())));
        List<DatasetItem> savedItems = new ArrayList<>();
        when(versions.countByDatasetId(dataset.getId())).thenReturn(0L);
        when(versions.save(any(DatasetVersion.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(items.save(any(DatasetItem.class))).thenAnswer(invocation -> {
            DatasetItem item = invocation.getArgument(0);
            savedItems.add(item);
            return item;
        });
        DatasetVersion created = service.createVersion("user", "p1", dataset.getId(), "v1",
                List.of(new DatasetItem(null, null, "input", "expected", "rubric", List.of("tag"), Instant.EPOCH)));
        when(versions.findByDatasetIdAndVersion(dataset.getId(), created.getVersion())).thenReturn(created);
        when(versions.findById(created.getId())).thenReturn(Optional.of(created));
        when(items.findByDatasetVersionId(eq(created.getId()), any(Pageable.class))).thenAnswer(invocation ->
                new PageImpl<>(savedItems));

        assertThat(service.findVersions("p1", dataset.getId(), PageRequest.of(0, 10)).getTotalElements()).isEqualTo(1);
        assertThat(service.getVersion("p1", dataset.getId(), 1).getContentHash()).isEqualTo(created.getContentHash());
        assertThat(service.findItems("p1", dataset.getId(), 1, PageRequest.of(0, 10)).getContent()).hasSize(1);
        assertThat(service.listItemsByVersionId("p1", created.getId())).hasSize(1);
        service.validateVersionForProject("p1", created.getId());
        service.lockVersion("p1", dataset.getId(), 1);
        assertThat(created.isLocked()).isTrue();
        verify(versions, times(2)).save(created);
    }

    @Test
    void missingAndForeignVersionsAreRejected() {
        Dataset dataset = dataset();
        when(datasets.findByIdAndProjectId(dataset.getId(), "p1")).thenReturn(Optional.of(dataset));
        when(versions.findByDatasetIdAndVersion(dataset.getId(), 3)).thenReturn(null);
        assertThatThrownBy(() -> service.getVersion("p1", dataset.getId(), 3))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("not found");

        DatasetVersion version = version();
        when(versions.findById("version-1")).thenReturn(Optional.of(version));
        assertThatThrownBy(() -> service.listItemsByVersionId("other-project", "version-1"))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                .hasMessageContaining("404 NOT_FOUND");
        assertThatThrownBy(() -> service.validateVersionForProject("other-project", "version-1"))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                .hasMessageContaining("404 NOT_FOUND");
        when(versions.findById("missing")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.validateVersionForProject("p1", "missing"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void deletingDatasetRemovesAllVersionItemsAndVersions() {
        Dataset dataset = dataset();
        DatasetVersion version = version();
        DatasetItem item = new DatasetItem("item-1", "version-1", "input", "expected", null, List.of(), Instant.EPOCH);
        when(datasets.findByIdAndProjectId(dataset.getId(), "p1")).thenReturn(Optional.of(dataset));
        when(versions.findByDatasetId(dataset.getId(), Pageable.unpaged())).thenReturn(new PageImpl<>(List.of(version)));
        when(items.findByDatasetVersionId("version-1", Pageable.unpaged())).thenReturn(new PageImpl<>(List.of(item)));

        service.deleteDataset("p1", dataset.getId());

        verify(items).deleteAll(List.of(item));
        verify(versions).delete(version);
        verify(datasets).delete(dataset);
    }

    private static Dataset dataset() {
        return new Dataset("dataset-1", "p1", "dataset", "description", Instant.EPOCH);
    }

    private static DatasetVersion version() {
        return new DatasetVersion("version-1", "dataset-1", 1, "v1", 1, "hash", Instant.EPOCH);
    }
}
