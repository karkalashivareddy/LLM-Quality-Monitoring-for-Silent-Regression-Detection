package com.klef.llmq.backend.stats;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.*;

class McNemarTestTest {

    @ParameterizedTest
    @CsvSource({
        "18, 12, 0.3616",
        "20, 14, 0.3915",
        "0, 0, 1.0",
        "5, 5, 1.0",
        "10, 0, 0.00195"
    })
    void exactMcNemarKnownAnswers(int b, int c, double expected) {
        double p = McNemarTest.exact(b, c);
        assertEquals(expected, p, 0.0001, "b=" + b + ", c=" + c);
    }

    @Test
    void exactMcNemarNoDiscordantPairs() {
        double p = McNemarTest.exact(0, 0);
        assertEquals(1.0, p);
    }

    @Test
    void exactMcNemarAllDiscordantOneWay() {
        double p = McNemarTest.exact(10, 0);
        assertTrue(p < 0.01);
    }

    @Test
    void exactMcNemarSymmetry() {
        double p1 = McNemarTest.exact(18, 12);
        double p2 = McNemarTest.exact(12, 18);
        assertEquals(p1, p2, 1e-10);
    }

    @Test
    void exactMcNemarRemainsStableAboveTheFormerUnderflowBoundary() {
        assertEquals(1.0, McNemarTest.exact(550, 550), 0.0);
        assertEquals(0.9759483422317682, McNemarTest.exact(551, 549), 1e-12);
        assertEquals(4.25316659936994e-46, McNemarTest.exact(1200, 600), 1e-57);
        assertEquals(McNemarTest.exact(1200, 600), McNemarTest.exact(600, 1200), 0.0);
    }

    @Test
    void exactMcNemarDoesNotOverflowDiscordantCountSum() {
        assertEquals(0.0, McNemarTest.exact(Integer.MAX_VALUE, 0));
    }

    @Test
    void exactMcNemarHandlesNearBalancedCountsAtIntegerLimit() {
        assertEquals(1.0, McNemarTest.exact(Integer.MAX_VALUE, Integer.MAX_VALUE - 2), 1e-12);
    }

    @Test
    void continuityCorrectedNoDiscordantPairs() {
        double p = McNemarTest.continuityCorrected(0, 0);
        assertEquals(1.0, p);
    }

    @Test
    void continuityCorrectedVsExact() {
        double exact = McNemarTest.exact(18, 12);
        double cc = McNemarTest.continuityCorrected(18, 12);
        assertTrue(cc >= exact || Math.abs(cc - exact) < 0.05);
    }

    @Test
    void invalidNegativeCounts() {
        assertThrows(IllegalArgumentException.class, () -> McNemarTest.exact(-1, 5));
        assertThrows(IllegalArgumentException.class, () -> McNemarTest.exact(5, -1));
        assertThrows(IllegalArgumentException.class, () -> McNemarTest.continuityCorrected(-1, 5));
    }

    @Test
    void binomialCdfHandlesDegenerateProbabilitiesAndSupportBoundaries() {
        assertEquals(1.0, McNemarTest.binomialCdf(0, 4, 0.0));
        assertEquals(0.0, McNemarTest.binomialCdf(0, 4, 1.0));
        assertEquals(1.0, McNemarTest.binomialCdf(4, 4, 0.37));
        assertEquals(1.0, McNemarTest.binomialCdf(0, 0, 0.37));
        assertEquals(0.6875, McNemarTest.binomialCdf(2, 4, 0.5), 1e-12);
    }

    @Test
    void binomialCdfRejectsInvalidParameters() {
        assertThrows(IllegalArgumentException.class, () -> McNemarTest.binomialCdf(-1, 4, 0.5));
        assertThrows(IllegalArgumentException.class, () -> McNemarTest.binomialCdf(0, -1, 0.5));
        assertThrows(IllegalArgumentException.class, () -> McNemarTest.binomialCdf(0, 4, Double.NaN));
        assertThrows(IllegalArgumentException.class, () -> McNemarTest.binomialCdf(0, 4, 1.01));
    }

    @Test
    void resultRecord() {
        McNemarTest.Result r = new McNemarTest.Result(18, 12);
        assertEquals(18, r.b());
        assertEquals(12, r.c());
        assertEquals(0.3616, r.exactPValue(), 0.0001);
        assertEquals(McNemarTest.continuityCorrected(18, 12), r.continuityCorrectedPValue(), 1e-10);
    }
}
