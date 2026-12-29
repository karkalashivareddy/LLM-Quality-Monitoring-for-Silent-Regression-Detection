package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.Alert;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.AlertRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.mockito.ArgumentCaptor;
import java.time.LocalDate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

class AlertControllerTest {
    private AlertRepository alerts;
    private ProjectMemberRepository members;
    private MongoTemplate mongoTemplate;
    private AlertController controller;
    private MockHttpServletRequest http;
    private final Pageable pageable = Pageable.ofSize(10);

    @BeforeEach
    void setUp() {
        alerts = mock(AlertRepository.class);
        members = mock(ProjectMemberRepository.class);
        mongoTemplate = mock(MongoTemplate.class);
        controller = new AlertController(alerts, members, mongoTemplate);
        http = new MockHttpServletRequest();
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("user-1", "n/a", List.of()));
    }

    @AfterEach
    void clearContext() { SecurityContextHolder.clearContext(); }

    @Test
    void listsAllAndAcknowledgmentFilteredAlertsAsResponses() {
        Alert alert = alert("a1", "p1");
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(alerts.findByProjectId("p1", pageable)).thenReturn(new PageImpl<>(List.of(alert)));
        when(alerts.findByProjectIdAndAcknowledged("p1", true, pageable)).thenReturn(new PageImpl<>(List.of(alert)));

        AlertController.AlertResponse all = controller.list("p1", null, null, null, null, pageable, http).getContent().getFirst();
        AlertController.AlertResponse filtered = controller.list("p1", true, null, null, null, pageable, http).getContent().getFirst();

        assertEquals("a1", all.id());
        assertEquals("gate-1", all.gatePolicyId());
        assertEquals("comparison-1", all.comparisonReportId());
        assertEquals("REGRESSION_DETECTED", all.type());
        assertEquals("CRITICAL", all.severity());
        assertFalse(all.acknowledged());
        assertEquals(all, filtered);
        verify(alerts).findByProjectId("p1", pageable);
        verify(alerts).findByProjectIdAndAcknowledged("p1", true, pageable);
    }

    @Test
    void acknowledgeChecksRoleAndProjectOwnershipBeforeSaving() {
        Alert alert = alert("a1", "p1");
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.EDITOR)));
        when(alerts.findById("a1")).thenReturn(Optional.of(alert));

        controller.acknowledge("p1", "a1", http);

        assertTrue(alert.isAcknowledged());
        assertEquals("user-1", alert.getAcknowledgedBy());
        verify(alerts).save(alert);

        when(alerts.findById("foreign")).thenReturn(Optional.of(alert("foreign", "p2")));
        assertThrows(AccessDeniedException.class, () -> controller.acknowledge("p1", "foreign", http));
        when(alerts.findById("missing")).thenReturn(Optional.empty());
        assertThrows(IllegalArgumentException.class, () -> controller.acknowledge("p1", "missing", http));
    }

    @Test
    void viewersMayReadButCannotAcknowledgeAndNonMembersCannotRead() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        assertThrows(AccessDeniedException.class, () -> controller.acknowledge("p1", "a1", http));
        when(members.findByProjectIdAndUserId("p2", "user-1")).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> controller.list("p2", null, null, null, null, pageable, http));
    }

    @Test
    void severityAndDatesAreScopedBeforePagination() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(mongoTemplate.count(any(Query.class), eq(Alert.class))).thenReturn(1L);
        when(mongoTemplate.find(any(Query.class), eq(Alert.class))).thenReturn(List.of(alert("a1", "p1")));

        var result = controller.list("p1", false, "CRITICAL,WARNING", LocalDate.parse("2026-01-01"),
                LocalDate.parse("2026-01-31"), pageable, http);

        assertEquals(1, result.getTotalElements());
        assertEquals("a1", result.getContent().getFirst().id());
        ArgumentCaptor<Query> query = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).find(query.capture(), eq(Alert.class));
        String filter = query.getValue().getQueryObject().toString();
        assertTrue(filter.contains("projectId"));
        assertTrue(filter.contains("p1"));
        assertTrue(filter.contains("acknowledged"));
        assertTrue(filter.contains("CRITICAL"));
        assertTrue(filter.contains("WARNING"));
        assertTrue(filter.contains("createdAt"));
        assertThrows(IllegalArgumentException.class, () -> controller.list("p1", null, "INVALID", null, null, pageable, http));
        assertThrows(IllegalArgumentException.class, () -> controller.list("p1", null, null,
                LocalDate.parse("2026-02-01"), LocalDate.parse("2026-01-01"), pageable, http));
    }

    @Test
    void directDetailDoesNotExposeAnotherProjectsAlert() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(alerts.findById("foreign")).thenReturn(Optional.of(alert("foreign", "p2")));
        ResponseStatusException missing = assertThrows(ResponseStatusException.class,
                () -> controller.get("p1", "foreign", http));
        assertEquals(404, missing.getStatusCode().value());
        when(members.findByProjectIdAndUserId("p2", "user-1")).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> controller.get("p2", "foreign", http));
    }

    private static Alert alert(String id, String projectId) {
        return new Alert(id, projectId, "gate-1", "comparison-1", "REGRESSION_DETECTED", "CRITICAL", "regression", Instant.now());
    }

    private static ProjectMember member(Role role) {
        return new ProjectMember("membership", "p1", "user-1", role, Instant.now());
    }
}
