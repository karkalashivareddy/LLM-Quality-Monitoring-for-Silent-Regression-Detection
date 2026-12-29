package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.TrendPoint;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.TrendPointRepository;
import java.time.Instant;
import java.time.LocalDate;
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
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

class TrendControllerTest {
    private TrendPointRepository trends;
    private ProjectMemberRepository members;
    private MongoTemplate mongoTemplate;
    private TrendController controller;
    private final Pageable pageable = Pageable.ofSize(10);

    @BeforeEach
    void setUp() {
        trends = mock(TrendPointRepository.class);
        members = mock(ProjectMemberRepository.class);
        mongoTemplate = mock(MongoTemplate.class);
        controller = new TrendController(trends, members, mongoTemplate);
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

        TrendController.TrendResponse all = controller.list("p1", null, null, null, pageable, new MockHttpServletRequest()).getContent().getFirst();
        TrendController.TrendResponse filtered = controller.list("p1", "accuracy", null, null, pageable, new MockHttpServletRequest()).getContent().getFirst();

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
                () -> controller.list("p1", null, null, null, pageable, new MockHttpServletRequest()));
        assertThrows(AccessDeniedException.class,
                () -> controller.metrics("p1", new MockHttpServletRequest()));
    }

    @Test
    void metricCatalogReturnsOnlyProjectMetricsAndDoesNotGuessCustomMetadata() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        when(mongoTemplate.findDistinct(any(Query.class), eq("metricName"), eq(TrendPoint.class), eq(String.class)))
                .thenReturn(List.of("custom_quality", "latency_ms", "token_cost_usd"));
        var metrics = controller.metrics("p1", new MockHttpServletRequest());
        assertEquals(List.of("custom_quality", "latency_ms", "token_cost_usd"), metrics.stream().map(TrendController.TrendMetricResponse::name).toList());
        assertNull(metrics.getFirst().unit());
        assertNull(metrics.getFirst().higherIsBetter());
        assertEquals("ms", metrics.get(1).unit());
        assertEquals(Boolean.FALSE, metrics.get(1).higherIsBetter());
        assertEquals("USD", metrics.get(2).unit());
        ArgumentCaptor<Query> catalog = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).findDistinct(catalog.capture(), eq("metricName"), eq(TrendPoint.class), eq(String.class));
        assertTrue(catalog.getValue().getQueryObject().toString().contains("p1"));
        assertEquals(0, catalog.getValue().getLimit());
    }

    @Test
    void rangeQueryScopesProjectAndMetricBeforePagingAndOmitsInvalidValues() {
        when(members.findByProjectIdAndUserId("p1", "user-1")).thenReturn(Optional.of(member(Role.VIEWER)));
        TrendPoint invalid = new TrendPoint("t2", "p1", "accuracy", Double.NaN, "run-2", Instant.EPOCH);
        when(mongoTemplate.count(any(Query.class), eq(TrendPoint.class))).thenReturn(1L);
        when(mongoTemplate.find(any(Query.class), eq(TrendPoint.class))).thenReturn(List.of(invalid));
        var page = controller.list("p1", "accuracy", LocalDate.parse("2026-01-01"),
                LocalDate.parse("2026-01-31"), pageable, new MockHttpServletRequest());
        assertNull(page.getContent().getFirst().value());
        ArgumentCaptor<Query> query = ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).find(query.capture(), eq(TrendPoint.class));
        String filter = query.getValue().getQueryObject().toString();
        assertTrue(filter.contains("projectId"));
        assertTrue(filter.contains("p1"));
        assertTrue(filter.contains("metricName"));
        assertTrue(filter.contains("recordedAt"));
        assertThrows(IllegalArgumentException.class, () -> controller.list("p1", "accuracy",
                LocalDate.parse("2026-02-01"), LocalDate.parse("2026-01-01"), pageable, new MockHttpServletRequest()));
    }

    private static ProjectMember member(Role role) {
        return new ProjectMember("membership", "p1", "user-1", role, Instant.now());
    }
}
