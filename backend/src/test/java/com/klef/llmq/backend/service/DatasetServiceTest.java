package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.domain.Dataset;
import com.klef.llmq.backend.domain.DatasetItem;
import com.klef.llmq.backend.domain.DatasetVersion;
import com.klef.llmq.backend.repository.DatasetItemRepository;
import com.klef.llmq.backend.repository.DatasetRepository;
import com.klef.llmq.backend.repository.DatasetVersionRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

class DatasetServiceTest {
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
    void versionHashIsStableAcrossItemAndTagOrdering() {
        Dataset dataset = dataset("dataset-1", "project-1");
        when(datasets.findByIdAndProjectId(dataset.getId(), "project-1")).thenReturn(Optional.of(dataset));
        when(versions.countByDatasetId(dataset.getId())).thenReturn(0L, 1L);
        when(versions.save(any(DatasetVersion.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(items.save(any(DatasetItem.class))).thenAnswer(invocation -> invocation.getArgument(0));
        DatasetItem a = item("alpha", "A", List.of("z", "a"));
        DatasetItem b = item("beta", "B", List.of("b"));

        DatasetVersion first = service.createVersion("user-1", "project-1", dataset.getId(), "first", List.of(a, b));
        DatasetVersion second = service.createVersion("user-1", "project-1", dataset.getId(), "second",
                List.of(item("beta", "B", List.of("b")), item("alpha", "A", List.of("a", "z"))));

        assertThat(first.getContentHash()).hasSize(64).isEqualTo(second.getContentHash());
        assertThat(first.getItemCount()).isEqualTo(2);
    }

    @Test
    void emptyVersionIsRejectedBeforePersistence() {
        assertThatThrownBy(() -> service.createVersion("user-1", "project-1", "dataset-1", "empty", List.of()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least one item");
        verify(versions, never()).save(any(DatasetVersion.class));
    }

    @Test
    void oversizedVersionIsRejectedBeforePersistence() {
        List<DatasetItem> itemsList = java.util.Collections.nCopies(5_001, item("input", "expected", List.of()));
        assertThatThrownBy(() -> service.createVersion("user-1", "project-1", "dataset-1", "large", itemsList))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("5,000");
        verify(versions, never()).save(any(DatasetVersion.class));
    }

    @Test
    void versionLoadRejectsChangedContent() {
        Dataset dataset = dataset("dataset-1", "project-1");
        DatasetVersion version = new DatasetVersion("version-1", dataset.getId(), 1, "v1", 1,
                "not-the-content-hash", Instant.now());
        when(datasets.findByIdAndProjectId(dataset.getId(), "project-1")).thenReturn(Optional.of(dataset));
        when(versions.findByDatasetIdAndVersion(dataset.getId(), 1)).thenReturn(version);
        when(items.findByDatasetVersionId("version-1", PageRequest.of(0, 50)))
                .thenReturn(new PageImpl<>(List.of(item("input", "expected", List.of("tag")))));
        when(items.findByDatasetVersionId("version-1", org.springframework.data.domain.Pageable.unpaged()))
                .thenReturn(new PageImpl<>(List.of(item("input", "expected", List.of("tag")))));

        assertThatThrownBy(() -> service.getVersion("project-1", dataset.getId(), 1))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("integrity");
    }

    @Test
    void datasetCannotBeReadThroughAnotherProject() {
        when(datasets.findByIdAndProjectId("dataset-1", "other-project")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getByIdAndProjectId("dataset-1", "other-project"))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                .hasMessageContaining("404 NOT_FOUND");
        verify(datasets).findByIdAndProjectId("dataset-1", "other-project");
        verify(datasets, never()).findById("dataset-1");
    }

    private Dataset dataset(String id, String projectId) {
        return new Dataset(id, projectId, "Dataset", "test", Instant.now());
    }

    private DatasetItem item(String input, String expected, List<String> tags) {
        return new DatasetItem(null, null, input, expected, "rubric", tags, Instant.now());
    }
}
