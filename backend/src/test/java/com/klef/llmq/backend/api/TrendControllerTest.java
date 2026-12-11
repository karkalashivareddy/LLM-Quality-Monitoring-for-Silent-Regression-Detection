package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.TrendPoint;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.TrendPointRepository;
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

class TrendControllerTest {
    private TrendPointRepository trends;
    private ProjectMemberRepository members;
    private TrendController controller;
    private final Pageable pageable = Pageable.ofSize(10);

    @BeforeEach
    void setUp() {
        trends = mock(TrendPointRepository.class);
        members = mock(ProjectMemberRepository.class);
        controller = new TrendController(trends, members);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("user-1", "n/a", List.of()));
    }

    @AfterEach
    void clearContext() { SecurityContextHolder.clearContext(); }

    @Test
    void listsProjectTrendsAndMetricFilteredTrends() {
        TrendPoint point = new TrendPoint("t1", "p1", "accuracy", 0.92, "run-1", Instant.EPOCH);
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(trends.findByProjectId("p1", pageable)).thenReturn(new PageImpl<>(List.of(point)));
        when(trends.findByProjectIdAndMetricName("p1", "accuracy", pageable)).thenReturn(new PageImpl<>(List.of(point)));

        TrendController.TrendResponse all = controller.list("p1", null, pageable, new MockHttpServletRequest()).getContent().getFirst();
        TrendController.TrendResponse filtered = controller.list("p1", "accuracy", pageable, new MockHttpServletRequest()).getContent().getFirst();

        assertEquals("t1", all.id());
        assertEquals("accuracy", all.metricName());
        assertEquals(0.92, all.value());
        assertEquals("run-1", all.runId());
        assertEquals(Instant.EPOCH, all.recordedAt());
        assertEquals(all, filtered);
        verify(trends).findByProjectId("p1", pageable);
        verify(trends).findByProjectIdAndMetricName("p1", "accuracy", pageable);
    }

    @Test
    void projectWithoutMembershipCannotReadTrendData() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class,
                () -> controller.list("p1", null, pageable, new MockHttpServletRequest()));
    }

    private static ProjectMember member(Role role) {
        return new ProjectMember("membership", "p1", "user-1", role, Instant.now());
    }
}
