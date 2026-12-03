package com.klef.llmq.backend.stats;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.*;

class WilsonIntervalTest {

    @ParameterizedTest
    @CsvSource({
        "90, 100, 0.8256, 0.9448",
        "0, 20, 0.0, 0.1611",
        "20, 20, 0.8389, 1.0",
        "50, 100, 0.4038, 0.5962",
        "1, 10, 0.0179, 0.4042",
        "9, 10, 0.5958, 0.9821"
    })
    void wilson95KnownAnswers(int successes, int trials, double expectedLower, double expectedUpper) {
        double[] ci = WilsonInterval.wilson95(successes, trials);
        assertEquals(expectedLower, ci[0], 0.0001, "Lower bound for " + successes + "/" + trials);
        assertEquals(expectedUpper, ci[1], 0.0001, "Upper bound for " + successes + "/" + trials);
    }

    @Test
    void wilson95AllSuccesses() {
        double[] ci = WilsonInterval.wilson95(100, 100);
        assertEquals(1.0, ci[1], 1e-10);
        assertTrue(ci[0] < 1.0);
    }

    @Test
    void wilson95AllFailures() {
        double[] ci = WilsonInterval.wilson95(0, 100);
        assertEquals(0.0, ci[0], 1e-10);
        assertTrue(ci[1] > 0.0);
    }

    @Test
    void wilson95Symmetric() {
        double[] ci1 = WilsonInterval.wilson95(30, 100);
        double[] ci2 = WilsonInterval.wilson95(70, 100);
        assertEquals(1.0 - ci2[1], ci1[0], 1e-10);
        assertEquals(1.0 - ci2[0], ci1[1], 1e-10);
    }

    @Test
    void wilsonWithCustomZ() {
        double[] ci95 = WilsonInterval.wilson(50, 100, 1.96);
        double[] ci99 = WilsonInterval.wilson(50, 100, 2.576);
        assertTrue(ci99[0] < ci95[0]);
        assertTrue(ci99[1] > ci95[1]);
    }

    @Test
    void invalidInputs() {
        assertThrows(IllegalArgumentException.class, () -> WilsonInterval.wilson95(-1, 100));
        assertThrows(IllegalArgumentException.class, () -> WilsonInterval.wilson95(101, 100));
        assertThrows(IllegalArgumentException.class, () -> WilsonInterval.wilson95(50, 0));
        assertThrows(IllegalArgumentException.class, () -> WilsonInterval.wilson95(50, -10));
    }

    @Test
    void resultRecord() {
        WilsonInterval.Result r = WilsonInterval.wilsonResult(90, 100);
        assertEquals(90, r.successes());
        assertEquals(100, r.trials());
        assertEquals(0.9, r.centre(), 1e-10);
        assertEquals(0.8256, r.lower(), 0.0001);
        assertEquals(0.9448, r.upper(), 0.0001);
    }
}