package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.PromptVersion;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.service.PromptVersionService;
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

class PromptVersionControllerTest {
    private PromptVersionService prompts;
    private ProjectMemberRepository members;
    private PromptVersionController controller;
    private MockHttpServletRequest http;
    private final Pageable pageable = Pageable.ofSize(10);

    @BeforeEach
    void setUp() {
        prompts = mock(PromptVersionService.class);
        members = mock(ProjectMemberRepository.class);
        controller = new PromptVersionController(prompts, members);
        http = new MockHttpServletRequest();
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("user-1", "n/a", List.of()));
    }

    @AfterEach
    void clearContext() { SecurityContextHolder.clearContext(); }

    @Test
    void editorCreatesPromptAndResponseCarriesVersionDetails() {
        PromptVersion prompt = prompt("prompt-1");
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.EDITOR)));
        when(prompts.create("p1", "customer-support", "Hello {{name}}", "support template")).thenReturn(prompt);

        PromptVersionController.PromptResponse response = controller.create("p1",
                new PromptVersionController.CreatePromptRequest("customer-support", "Hello {{name}}", "support template"), http);

        assertEquals("prompt-1", response.id());
        assertEquals("customer-support", response.name());
        assertEquals("Hello {{name}}", response.template());
        assertEquals("support template", response.description());
        assertEquals(3, response.version());
    }

    @Test
    void projectMembersCanListAndReadPromptVersions() {
        PromptVersion prompt = prompt("prompt-1");
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(prompts.findByProjectId("p1", pageable)).thenReturn(new PageImpl<>(List.of(prompt)));
        when(prompts.getByIdAndProjectId("prompt-1", "p1")).thenReturn(prompt);

        PromptVersionController.PromptResponse listed = controller.list("p1", pageable, http).getContent().getFirst();
        PromptVersionController.PromptResponse fetched = controller.get("p1", "prompt-1", http);

        assertEquals("prompt-1", listed.id());
        assertEquals(3, listed.version());
        assertEquals(listed, fetched);
        verify(prompts).getByIdAndProjectId("prompt-1", "p1");
    }

    @Test
    void editorCanDeleteButViewerCannotWriteAndNonMemberCannotRead() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.EDITOR)));
        controller.delete("p1", "prompt-1", http);
        verify(prompts).delete("p1", "prompt-1");

        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        assertThrows(AccessDeniedException.class, () -> controller.create("p1",
                new PromptVersionController.CreatePromptRequest("name", "template", null), http));
        assertThrows(AccessDeniedException.class, () -> controller.delete("p1", "prompt-1", http));
        when(members.findByProjectIdAndUserId("p2", "user-1")).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> controller.get("p2", "prompt-1", http));
    }

    private static PromptVersion prompt(String id) {
        return new PromptVersion(id, "p1", "customer-support", "Hello {{name}}", "support template", 3, Instant.EPOCH);
    }

    private static ProjectMember member(Role role) {
        return new ProjectMember("membership", "p1", "user-1", role, Instant.now());
    }
}
