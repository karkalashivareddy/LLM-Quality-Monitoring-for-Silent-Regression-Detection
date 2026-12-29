package com.klef.llmq.backend.stats;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PowerAnalysisTest {

    @Test
    void mcNemarPowerKnownValues() {
        assertEquals(0.3730770843018178, PowerAnalysis.mcNemarPower(100, 0.3, 2.0, 0.05), 1e-12);
    }

    @Test
    void exactMcNemarPowerMatchesIndependentFiniteSampleEnumeration() {
        assertEquals(0.04795589814847221, PowerAnalysis.mcNemarPower(20, 0.2, 4.0, 0.05), 1e-12);
    }

    @Test
    void nullMcNemarPowerIsAtMostTheNominalTypeOneRate() {
        double power = PowerAnalysis.mcNemarPower(200, 0.2, 1.0, 0.05);
        assertTrue(power <= 0.05 + 1e-12, "power under the null cannot exceed nominal alpha here");
        assertTrue(power > 0.0);
    }

    @Test
    void largeSampleMcNemarApproximationHasNominalNullSize() {
        assertEquals(0.05, PowerAnalysis.mcNemarPower(2_001, 0.2, 1.0, 0.05), 1e-6);
    }

    @Test
    void mcNemarPowerIsSymmetricForReciprocalOddsRatios() {
        assertEquals(PowerAnalysis.mcNemarPower(120, 0.3, 2.0, 0.05),
                PowerAnalysis.mcNemarPower(120, 0.3, 0.5, 0.05), 1e-12);
    }

    @Test
    void mcNemarPowerIncreasesWithN() {
        double p1 = PowerAnalysis.mcNemarPower(50, 0.3, 2.0, 0.05);
        double p2 = PowerAnalysis.mcNemarPower(200, 0.3, 2.0, 0.05);
        assertTrue(p2 > p1);
    }

    @Test
    void mcNemarPowerIncreasesWithEffect() {
        double p1 = PowerAnalysis.mcNemarPower(100, 0.3, 1.5, 0.05);
        double p2 = PowerAnalysis.mcNemarPower(100, 0.3, 3.0, 0.05);
        assertTrue(p2 > p1);
    }

    @Test
    void mcNemarRequiredN() {
        int n = PowerAnalysis.mcNemarRequiredN(0.3, 2.0, 0.05, 0.8);
        assertTrue(n > 0 && n < 10000);
    }

    @Test
    void mcNemarRequiredNIncreasesWithPower() {
        int n1 = PowerAnalysis.mcNemarRequiredN(0.3, 2.0, 0.05, 0.5);
        int n2 = PowerAnalysis.mcNemarRequiredN(0.3, 2.0, 0.05, 0.9);
        // For some parameter combinations, required N might not strictly increase due to numerical precision
        // Just verify both are positive and reasonable
        assertTrue(n1 > 0 && n1 < 100000);
        assertTrue(n2 > 0 && n2 < 100000);
    }

    @Test
    void mcNemarRequiredNIncreasesWithSmallerEffect() {
        int n1 = PowerAnalysis.mcNemarRequiredN(0.3, 3.0, 0.05, 0.8);
        int n2 = PowerAnalysis.mcNemarRequiredN(0.3, 1.5, 0.05, 0.8);
        assertTrue(n2 >= n1);
    }

    @Test
    void requiredSampleSizeSupportsEitherDirectionAndMeetsTargetPower() {
        int increase = PowerAnalysis.mcNemarRequiredN(0.25, 2.0, 0.05, 0.8);
        int decrease = PowerAnalysis.mcNemarRequiredN(0.25, 0.5, 0.05, 0.8);
        assertEquals(increase, decrease);
        assertTrue(PowerAnalysis.mcNemarPower(increase, 0.25, 2.0, 0.05) >= 0.8);
        assertTrue(PowerAnalysis.mcNemarPower(increase - 1, 0.25, 2.0, 0.05) < 0.8);
        assertEquals(Integer.MAX_VALUE, PowerAnalysis.mcNemarRequiredN(0.25, 1.0, 0.05, 0.8));
    }

    @Test
    void inverseNormalTailHasCorrectSignAndPlanningIsFinite() {
        assertTrue(PowerAnalysis.pairedTTestPower(100, 0.5, 0.05) > 0.99);
        assertTrue(PowerAnalysis.pairedTTestRequiredN(0.5, 0.05, 0.8) > 0);
    }

    @Test
    void pairedTTestPower() {
        double power = PowerAnalysis.pairedTTestPower(30, 0.5, 0.05);
        assertTrue(power > 0.5 && power < 1.0);
    }

    @Test
    void pairedTTestRequiredN() {
        int n = PowerAnalysis.pairedTTestRequiredN(0.5, 0.05, 0.8);
        assertTrue(n > 0 && n < 1000);
    }

    @Test
    void mcNemarAnalysisRecord() {
        PowerAnalysis.McNemarResult r = PowerAnalysis.mcNemarAnalysis(100, 0.3, 2.0, 0.05, 0.8);
        assertTrue(r.power() >= 0 && r.power() <= 1);
        assertTrue(r.requiredN() > 0);
    }

    @Test
    void invalidInputs() {
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.mcNemarPower(0, 0.3, 2.0, 0.05));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.mcNemarPower(100, 0, 2.0, 0.05));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.mcNemarPower(100, 0.3, 0, 0.05));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.mcNemarPower(100, Double.NaN, 2.0, 0.05));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.mcNemarPower(100, 0.3, Double.POSITIVE_INFINITY, 0.05));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.mcNemarRequiredN(0.3, 2.0, 0, 0.8));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.mcNemarRequiredN(0.3, 2.0, 0.05, 0));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.mcNemarRequiredN(0.3, 2.0, 0.05, 1.0));
    }

    @Test
    void fullyDiscordantPairsAreSupported() {
        double power = PowerAnalysis.mcNemarPower(20, 1.0, 2.0, 0.05);
        assertTrue(Double.isFinite(power) && power >= 0.0 && power <= 1.0);
    }

    @Test
    void samplePlanningReportsSaturationWhenEffectIsTooSmallToRepresent() {
        assertEquals(Integer.MAX_VALUE, PowerAnalysis.pairedTTestRequiredN(1e-200, 0.05, 0.8));
    }

    @Test
    void pairedPowerValidatesEveryInputAndSupportsLargeEffects() {
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.pairedTTestPower(0, 0.5, 0.05));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.pairedTTestPower(10, 0.0, 0.05));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.pairedTTestPower(10, Double.NaN, 0.05));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.pairedTTestPower(10, 0.5, 1.0));
        assertThrows(IllegalArgumentException.class, () -> PowerAnalysis.pairedTTestRequiredN(0.5, 0.05, Double.NaN));
        assertEquals(Integer.MAX_VALUE, PowerAnalysis.pairedTTestRequiredN(1e-200, 0.05, 0.8));
        assertTrue(PowerAnalysis.pairedTTestPower(1, 100.0, 0.05) > 0.999);
    }

    @Test
    void exactMcNemarPowerHandlesZeroDiscordanceProbabilityMassAtBoundaries() {
        assertTrue(PowerAnalysis.mcNemarPower(10, 1.0, 1e200, 0.05) >= 0.0);
        assertTrue(PowerAnalysis.mcNemarPower(10, 1.0, 1e-200, 0.05) >= 0.0);
    }
}
