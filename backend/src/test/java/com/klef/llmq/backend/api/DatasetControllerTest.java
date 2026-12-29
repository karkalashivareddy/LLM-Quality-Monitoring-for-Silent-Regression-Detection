package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.Dataset;
import com.klef.llmq.backend.domain.DatasetItem;
import com.klef.llmq.backend.domain.DatasetVersion;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.DatasetRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.service.DatasetService;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

class DatasetControllerTest {
    private DatasetRepository datasets;
    private DatasetService service;
    private ProjectMemberRepository members;
    private DatasetController controller;
    private MockHttpServletRequest http;
    private final Pageable pageable = Pageable.ofSize(10);

    @BeforeEach
    void setUp() {
        datasets = mock(DatasetRepository.class);
        service = mock(DatasetService.class);
        members = mock(ProjectMemberRepository.class);
        controller = new DatasetController(datasets, service, members);
        http = new MockHttpServletRequest();
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("user-1", "n/a", List.of()));
    }

    @AfterEach
    void clearContext() { SecurityContextHolder.clearContext(); }

    @Test
    void editorCreatesDatasetAndVersionWithExpectedEvidenceFields() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.EDITOR)));
        when(service.create("p1", "Support data", "test data")).thenReturn(dataset("d1"));
        when(service.createVersion(eq("user-1"), eq("p1"), eq("d1"), eq("v1"), anyList())).thenAnswer(invocation -> {
            List<DatasetItem> input = invocation.getArgument(4);
            assertEquals(1, input.size());
            assertEquals("question", input.getFirst().getInput());
            assertEquals("answer", input.getFirst().getExpectedOutput());
            assertEquals("exact", input.getFirst().getRubric());
            assertEquals(List.of("billing"), input.getFirst().getTags());
            assertNull(input.getFirst().getId());
            return version("version-1");
        });

        assertEquals("d1", controller.create("p1", new DatasetController.CreateDatasetRequest("Support data", "test data"), http).id());
        DatasetController.DatasetVersionResponse response = controller.createVersion("p1", "d1",
                new DatasetController.DatasetVersionRequest("v1", List.of(
                        new DatasetController.DatasetItemRequest("question", "answer", "exact", List.of("billing")))), http);
        assertEquals("version-1", response.id());
        assertEquals(1, response.itemCount());
    }

    @Test
    void listsDatasetsVersionsAndVersionItemsAsMappedDtos() {
        Dataset dataset = dataset("d1");
        DatasetVersion version = version("v1");
        DatasetItem item = new DatasetItem("i1", "v1", "question", "answer", "exact", List.of("tag"), Instant.EPOCH);
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(service.findByProjectId("p1", pageable)).thenReturn(new PageImpl<>(List.of(dataset)));
        when(service.findVersions("p1", "d1", pageable)).thenReturn(new PageImpl<>(List.of(version)));
        when(service.getVersion("p1", "d1", 1)).thenReturn(version);
        when(service.findItems("p1", "d1", 1, pageable)).thenReturn(new PageImpl<>(List.of(item)));

        assertEquals("d1", controller.list("p1", pageable, http).getContent().getFirst().id());
        assertEquals("v1", controller.listVersions("p1", "d1", pageable, http).getContent().getFirst().id());
        assertEquals(1, controller.getVersion("p1", "d1", 1, http).version());
        DatasetController.DatasetItemResponse itemResponse = controller.listItems("p1", "d1", 1, pageable, http).getContent().getFirst();
        assertEquals("i1", itemResponse.id());
        assertEquals("answer", itemResponse.expectedOutput());
        assertEquals("exact", itemResponse.rubric());
        assertEquals(List.of("tag"), itemResponse.tags());
    }

    @Test
    void viewerCanReadDatasetDetailWithinProjectAndCrossProjectLookupIsRejected() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(service.getByIdAndProjectId("d1", "p1")).thenReturn(dataset("d1"));

        DatasetController.DatasetResponse response = controller.get("p1", "d1", http);
        assertEquals("d1", response.id());
        assertEquals("Support data", response.name());
        assertEquals("test data", response.description());

        when(service.getByIdAndProjectId("d1", "p2")).thenThrow(new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_FOUND, "Dataset not found"));
        when(members.findByProjectIdAndUserId("p2", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        assertEquals(404, assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> controller.get("p2", "d1", http)).getStatusCode().value());
    }

    @Test
    void editorCanLockAndDeleteDataset() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.ADMIN)));
        controller.lockVersion("p1", "d1", 1, http);
        controller.delete("p1", "d1", http);
        verify(service).lockVersion("p1", "d1", 1);
        verify(service).deleteDataset("p1", "d1");
    }

    @Test
    void viewerCanReadButCannotCreateVersionLockOrDeleteAndNonMemberIsDenied() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        assertThrows(AccessDeniedException.class, () -> controller.create("p1",
                new DatasetController.CreateDatasetRequest("name", null), http));
        assertThrows(AccessDeniedException.class, () -> controller.createVersion("p1", "d1",
                new DatasetController.DatasetVersionRequest("v1", List.of()), http));
        assertThrows(AccessDeniedException.class, () -> controller.lockVersion("p1", "d1", 1, http));
        assertThrows(AccessDeniedException.class, () -> controller.delete("p1", "d1", http));
        when(members.findByProjectIdAndUserId("p2", "user-1")).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> controller.list("p2", pageable, http));
    }

    private static Dataset dataset(String id) {
        return new Dataset(id, "p1", "Support data", "test data", Instant.EPOCH);
    }

    private static DatasetVersion version(String id) {
        return new DatasetVersion(id, "d1", 1, "v1", 1, "hash", Instant.EPOCH);
    }

    private static ProjectMember member(Role role) {
        return new ProjectMember("membership", "p1", "user-1", role, Instant.now());
    }
}
