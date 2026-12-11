package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.service.GatePolicyService;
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

class GatePolicyControllerTest {
    private GatePolicyService service;
    private GatePolicyRepository policies;
    private ProjectMemberRepository members;
    private GatePolicyController controller;
    private MockHttpServletRequest http;
    private final Pageable pageable = Pageable.ofSize(10);

    @BeforeEach
    void setUp() {
        service = mock(GatePolicyService.class);
        policies = mock(GatePolicyRepository.class);
        members = mock(ProjectMemberRepository.class);
        controller = new GatePolicyController(service, policies, members);
        http = new MockHttpServletRequest();
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("user-1", "n/a", List.of()));
    }

    @AfterEach
    void clearContext() { SecurityContextHolder.clearContext(); }

    @Test
    void editorCanCreateUpdateAndToggleGatePolicy() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.EDITOR)));
        GatePolicy policy = policy("g1", "p1");
        GatePolicyController.CreateGateRequest request = request();
        when(service.create("p1", "production", "release criteria", 0.05, 0.8, request.metrics())).thenReturn(policy);
        when(service.update("g1", "p1", "production", "release criteria", 0.05, 0.8, request.metrics())).thenReturn(policy);

        GatePolicyController.GateResponse created = controller.create("p1", request, http);
        GatePolicyController.GateResponse updated = controller.update("p1", "g1", request, http);
        assertEquals("production", created.name());
        assertEquals(1, created.metrics().size());
        assertEquals("accuracy", created.metrics().getFirst().name());
        assertTrue(created.enabled());
        assertEquals(created, updated);
        controller.disable("p1", "g1", http);
        controller.enable("p1", "g1", http);
        verify(service).setEnabled("g1", "p1", false);
        verify(service).setEnabled("g1", "p1", true);
    }

    @Test
    void readersCanListAndGetOwnedPolicyButCrossProjectAccessIsDenied() {
        GatePolicy policy = policy("g1", "p1");
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(policies.findByProjectId("p1", pageable)).thenReturn(new PageImpl<>(List.of(policy)));
        when(policies.findById("g1")).thenReturn(Optional.of(policy));

        GatePolicyController.GateResponse listed = controller.list("p1", pageable, http).getContent().getFirst();
        GatePolicyController.GateResponse fetched = controller.get("p1", "g1", http);
        assertEquals("g1", listed.id());
        assertEquals(0.05, listed.alpha());
        assertEquals(0.8, listed.targetPower());
        assertEquals(listed, fetched);

        GatePolicy foreign = policy("foreign", "p2");
        when(policies.findById("foreign")).thenReturn(Optional.of(foreign));
        assertThrows(AccessDeniedException.class, () -> controller.get("p1", "foreign", http));
        when(policies.findById("missing")).thenReturn(Optional.empty());
        assertThrows(IllegalArgumentException.class, () -> controller.get("p1", "missing", http));
    }

    @Test
    void viewerCannotCreateUpdateOrToggleAndNonMemberCannotRead() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        assertThrows(AccessDeniedException.class, () -> controller.create("p1", request(), http));
        assertThrows(AccessDeniedException.class, () -> controller.update("p1", "g1", request(), http));
        assertThrows(AccessDeniedException.class, () -> controller.disable("p1", "g1", http));
        assertThrows(AccessDeniedException.class, () -> controller.enable("p1", "g1", http));
        when(members.findByProjectIdAndUserId("p2", "user-1")).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> controller.list("p2", pageable, http));
    }

    private static GatePolicyController.CreateGateRequest request() {
        return new GatePolicyController.CreateGateRequest("production", "release criteria", 0.05, 0.8,
                List.of(new GatePolicyController.MetricConfigRequest("accuracy", true, 0.05, true)));
    }

    private static GatePolicy policy(String id, String projectId) {
        GatePolicy.MetricGateConfig config = new GatePolicy.MetricGateConfig();
        config.setName("accuracy");
        config.setBinary(true);
        config.setTolerance(0.05);
        config.setHigherIsBetter(true);
        return new GatePolicy(id, projectId, "production", "release criteria", 0.05, 0.8, List.of(config), Instant.EPOCH);
    }

    private static ProjectMember member(Role role) {
        return new ProjectMember("membership", "p1", "user-1", role, Instant.now());
    }
}
