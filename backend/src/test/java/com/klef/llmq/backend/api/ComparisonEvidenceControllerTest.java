package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.*;
import com.klef.llmq.backend.repository.*;
import com.klef.llmq.backend.service.ComparisonService;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

class ComparisonEvidenceControllerTest {
    ComparisonReportRepository reports = mock(ComparisonReportRepository.class);
    ProjectMemberRepository members = mock(ProjectMemberRepository.class);
    RunItemRepository items = mock(RunItemRepository.class);
    ScoreRepository scores = mock(ScoreRepository.class);
    EvalRunRepository runs = mock(EvalRunRepository.class);
    ComparisonController controller = new ComparisonController(mock(ComparisonService.class), reports,
            mock(GatePolicyRepository.class), members, items, scores, runs);
    ComparisonReport report;

    @BeforeEach void setup() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("u1", "n/a", List.of()));
        when(members.findByProjectIdAndUserId("p1", "u1")).thenReturn(Optional.of(new ProjectMember("m", "p1", "u1", Role.VIEWER, Instant.EPOCH)));
        var metric = new ComparisonReport.MetricComparison(); metric.setName("quality");
        report = new ComparisonReport("c1", "p1", "base", "cand", "dv", null, "PASS", List.of(metric), "", 0, Instant.EPOCH);
        when(reports.findById("c1")).thenReturn(Optional.of(report));
        when(runs.findById("base")).thenReturn(Optional.of(new EvalRun("base", "p1", "dv", "prompt", "model", Instant.EPOCH)));
        when(runs.findById("cand")).thenReturn(Optional.of(new EvalRun("cand", "p1", "dv", "prompt", "model", Instant.EPOCH)));
    }
    @AfterEach void clear() { SecurityContextHolder.clearContext(); }

    @Test void pairsBeforePagingAcrossReorderedRunsAndReportsMissingInvalidAndDuplicateEvidence() {
        when(items.findByRunId("base")).thenReturn(List.of(item("b-a", "a"), item("b-c", "c"), item("b-b", "b"), item("b-dup", "dup"), item("b-dup2", "dup"), item("b-invalid", "invalid")));
        when(items.findByRunId("cand")).thenReturn(List.of(item("c-b", "b"), item("c-a", "a"), item("c-extra", "extra"), item("c-dup", "dup"), item("c-invalid", "invalid")));
        when(scores.findByRunItemIdIn(anyList())).thenReturn(List.of(
                score("b-a", 1), score("c-a", 2), score("b-b", 3), score("c-b", 4),
                score("b-invalid", Double.NaN), score("c-invalid", 5)));
        var first = controller.evidence("p1", "c1", "quality", 0, 1, new MockHttpServletRequest());
        var second = controller.evidence("p1", "c1", "quality", 1, 1, new MockHttpServletRequest());
        assertEquals(2, first.totalMatched()); assertEquals("a", first.items().getFirst().datasetItemId());
        assertEquals("b", second.items().getFirst().datasetItemId());
        assertEquals(1, first.missingBaseline()); assertEquals(1, first.missingCandidate());
        assertEquals(2, first.invalidValues());
        assertEquals("quality", second.metricName());
    }

    @Test void rejectsForeignProjectBeforeReadingRunEvidence() {
        var foreign = new ComparisonReport("c1", "other", "base", "cand", "dv", null, "PASS", List.of(), "", 0, Instant.EPOCH);
        when(reports.findById("c1")).thenReturn(Optional.of(foreign));
        assertThrows(AccessDeniedException.class, () -> controller.evidence("p1", "c1", "quality", 0, 10, new MockHttpServletRequest()));
        verifyNoInteractions(items, scores);
    }

    @Test void rejectsRunFromAnotherProjectBeforeReadingItemEvidence() {
        when(runs.findById("cand")).thenReturn(Optional.of(new EvalRun("cand", "other", "dv", "prompt", "model", Instant.EPOCH)));
        assertThrows(AccessDeniedException.class, () -> controller.evidence("p1", "c1", "quality", 0, 10, new MockHttpServletRequest()));
        verifyNoInteractions(items, scores);
    }

    @Test void namesMissingSidesFromTheAbsentRunAndKeepsLastPageStable() {
        when(items.findByRunId("base")).thenReturn(List.of(item("b-a", "a"), item("b-b", "b"), item("b-c", "c")));
        when(items.findByRunId("cand")).thenReturn(List.of(item("c-b", "b"), item("c-a", "a"), item("c-d", "d"), item("c-e", "e")));
        when(scores.findByRunItemIdIn(anyList())).thenReturn(List.of(score("b-a", 1), score("c-a", 2), score("b-b", 3), score("c-b", 4)));
        var last = controller.evidence("p1", "c1", "quality", 1, 1, new MockHttpServletRequest());
        assertEquals(2, last.totalMatched());
        assertEquals("b", last.items().getFirst().datasetItemId());
        assertEquals(2, last.missingBaseline());
        assertEquals(1, last.missingCandidate());
    }

    @Test void invalidatesDuplicateScoresAndBoundsLargePageOffset() {
        when(items.findByRunId("base")).thenReturn(List.of(item("b-a", "a")));
        when(items.findByRunId("cand")).thenReturn(List.of(item("c-a", "a")));
        when(scores.findByRunItemIdIn(anyList())).thenReturn(List.of(score("b-a", 1), score("b-a", 2), score("c-a", 1)));
        var evidence = controller.evidence("p1", "c1", "quality", Integer.MAX_VALUE, 100, new MockHttpServletRequest());
        assertEquals(0, evidence.totalMatched());
        assertEquals(1, evidence.invalidValues());
        assertTrue(evidence.items().isEmpty());
    }

    private static RunItem item(String id, String datasetId) { return new RunItem(id, "run", datasetId, "input-" + datasetId, Instant.EPOCH); }
    private static Score score(String item, double value) { return new Score(UUID.randomUUID().toString(), item, "quality", value, Map.of(), Instant.EPOCH); }
}
