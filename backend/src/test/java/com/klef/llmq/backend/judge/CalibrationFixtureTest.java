package com.klef.llmq.backend.judge;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class CalibrationFixtureTest {

    @Test
    void getDefaultFixtures_returnsNonEmptyList() {
        List<CalibrationFixture.Fixture> fixtures = CalibrationFixture.getDefaultFixtures();

        assertNotNull(fixtures);
        assertFalse(fixtures.isEmpty());
        assertEquals(10, fixtures.size());
    }

    @Test
    void getFixturesByCategory_returnsFilteredFixtures() {
        List<CalibrationFixture.Fixture> factual = CalibrationFixture.getFixturesByCategory("factual");
        List<CalibrationFixture.Fixture> code = CalibrationFixture.getFixturesByCategory("code");
        List<CalibrationFixture.Fixture> history = CalibrationFixture.getFixturesByCategory("history");
        List<CalibrationFixture.Fixture> math = CalibrationFixture.getFixturesByCategory("math");
        List<CalibrationFixture.Fixture> explanation = CalibrationFixture.getFixturesByCategory("explanation");

        assertEquals(2, factual.size());
        assertEquals(2, code.size());
        assertEquals(2, history.size());
        assertEquals(2, math.size());
        assertEquals(2, explanation.size());
    }

    @Test
    void getFixturesByDifficulty_returnsFilteredFixtures() {
        List<CalibrationFixture.Fixture> easy = CalibrationFixture.getFixturesByDifficulty("easy");
        List<CalibrationFixture.Fixture> medium = CalibrationFixture.getFixturesByDifficulty("medium");
        List<CalibrationFixture.Fixture> hard = CalibrationFixture.getFixturesByDifficulty("hard");
        List<CalibrationFixture.Fixture> trivial = CalibrationFixture.getFixturesByDifficulty("trivial");

        assertEquals(2, easy.size());
        assertEquals(4, medium.size());
        assertEquals(2, hard.size());
        assertEquals(2, trivial.size());
    }

    @Test
    void fixture_hasRequiredFields() {
        CalibrationFixture.Fixture fixture = CalibrationFixture.getDefaultFixtures().get(0);

        assertNotNull(fixture.id());
        assertNotNull(fixture.prompt());
        assertNotNull(fixture.actualOutput());
        assertNotNull(fixture.expectedOutput());
        assertNotNull(fixture.rubric());
        assertNotNull(fixture.criteria());
        assertTrue(fixture.humanScore() >= 0.0 && fixture.humanScore() <= 1.0);
        assertNotNull(fixture.metadata());
    }

    @Test
    void calibrationReport_hasValidMetrics() {
        CalibrationFixture.CalibrationReport report = new CalibrationFixture.CalibrationReport(
            0.85, 0.82, 0.9, 0.75, 10, 0.12, 0.15,
            List.of(new CalibrationFixture.Point("1", 1.0, 0.9, 0.8)),
            "test-judge"
        );

        assertEquals(0.85, report.pearsonCorrelation());
        assertEquals(0.82, report.spearmanCorrelation());
        assertEquals(0.9, report.accuracy());
        assertEquals(0.75, report.cohensKappa());
        assertEquals(10, report.sampleSize());
        assertEquals(0.12, report.meanAbsoluteError());
        assertEquals(0.15, report.rootMeanSquaredError());
        assertEquals(1, report.points().size());
        assertEquals("test-judge", report.judgeName());
    }

    @Test
    void point_hasRequiredFields() {
        CalibrationFixture.Point point = new CalibrationFixture.Point("fixture-1", 1.0, 0.9, 0.8);

        assertEquals("fixture-1", point.fixtureId());
        assertEquals(1.0, point.humanScore());
        assertEquals(0.9, point.judgeScore());
        assertEquals(0.8, point.confidence());
    }
}
