package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.service.ModelConfigService;
import java.time.Instant;
import java.util.List;
import java.util.Map;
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

class ModelConfigControllerTest {
    private ModelConfigService service;
    private ProjectMemberRepository members;
    private ModelConfigController controller;
    private MockHttpServletRequest http;
    private final Pageable pageable = Pageable.ofSize(10);

    @BeforeEach
    void setUp() {
        service = mock(ModelConfigService.class);
        members = mock(ProjectMemberRepository.class);
        controller = new ModelConfigController(service, members);
        http = new MockHttpServletRequest();
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("user-1", "n/a", List.of()));
    }

    @AfterEach
    void clearContext() { SecurityContextHolder.clearContext(); }

    @Test
    void createAcceptsApiKeyButNeverReturnsItAndListGetMapConfig() {
        ModelConfig model = model("m1", "mock");
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.EDITOR)));
        when(service.create("p1", "local model", "mock", "mock-v1", Map.of("temperature", 0.1), "secret-value"))
                .thenReturn(model);
        when(service.findByProjectId("p1", pageable)).thenReturn(new PageImpl<>(List.of(model)));
        when(service.getByIdAndProjectId("m1", "p1")).thenReturn(model);

        ModelConfigController.ModelResponse created = controller.create("p1",
                new ModelConfigController.CreateModelRequest("local model", "mock", "mock-v1", Map.of("temperature", 0.1), "secret-value"), http);
        ModelConfigController.ModelResponse listed = controller.list("p1", pageable, http).getContent().getFirst();
        ModelConfigController.ModelResponse fetched = controller.get("p1", "m1", http);

        assertEquals("m1", created.id());
        assertEquals("mock-v1", created.model());
        assertEquals(Map.of("temperature", 0.1), listed.parameters());
        assertEquals(created, fetched);
        assertTrue(List.of(ModelConfigController.ModelResponse.class.getRecordComponents()).stream()
                .noneMatch(component -> component.getName().toLowerCase().contains("key")),
                "API key must remain write-only");
    }

    @Test
    void updateDeleteAndConnectivityTestUseProjectRoleChecks() {
        ModelConfig model = model("m1", "mock");
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.ADMIN)));
        when(service.update("p1", "m1", "updated", "mock", "mock-v2", Map.of(), null)).thenReturn(model);
        when(service.getByIdAndProjectId("m1", "p1")).thenReturn(model);

        assertEquals("m1", controller.update("p1", "m1",
                new ModelConfigController.UpdateModelRequest("updated", "mock", "mock-v2", Map.of(), null), http).id());
        ModelConfigController.ModelTestResponse mockResult = controller.test("p1", "m1", http);
        assertTrue(mockResult.success());
        assertEquals("mock-v1", mockResult.modelName());
        assertNull(mockResult.error());
        controller.delete("p1", "m1", http);
        verify(service).delete("p1", "m1");

        ModelConfig remote = model("remote", "openai-compatible");
        when(service.getByIdAndProjectId("remote", "p1")).thenReturn(remote);
        ModelConfigController.ModelTestResponse remoteResult = controller.test("p1", "remote", http);
        assertFalse(remoteResult.success());
        assertNotNull(remoteResult.error());
        assertTrue(remoteResult.error().contains("disabled"));
    }

    @Test
    void viewersMayReadAndTestButCannotMutateAndNonMembersAreDenied() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        assertThrows(AccessDeniedException.class, () -> controller.create("p1",
                new ModelConfigController.CreateModelRequest("name", "mock", "model", Map.of(), null), http));
        assertThrows(AccessDeniedException.class, () -> controller.update("p1", "m1",
                new ModelConfigController.UpdateModelRequest("name", "mock", "model", Map.of(), null), http));
        assertThrows(AccessDeniedException.class, () -> controller.delete("p1", "m1", http));
        when(members.findByProjectIdAndUserId("p2", "user-1")).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> controller.list("p2", pageable, http));
    }

    private static ModelConfig model(String id, String provider) {
        return new ModelConfig(id, "p1", "local model", provider, "mock-v1", Map.of("temperature", 0.1), "ciphertext", Instant.EPOCH);
    }

    private static ProjectMember member(Role role) {
        return new ProjectMember("membership", "p1", "user-1", role, Instant.now());
    }
}
