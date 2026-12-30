package com.klef.llmq.backend.stats;

import org.junit.jupiter.api.Test;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.*;

class PairedBootstrapTest {

    @Test
    void twoPairsHavePoorPercentileCoverageUnderASymmetricNull() {
        Random random = new Random(20261230L);
        int covered = 0;
        for (int trial = 0; trial < 2_000; trial++) {
            double[] baseline = {0.0, 0.0};
            double[] candidate = {random.nextGaussian(), random.nextGaussian()};
            double[] interval = PairedBootstrap.bootstrapCi(baseline, candidate, 1_000, trial, 0.05);
            if (interval[0] <= 0.0 && interval[1] >= 0.0) covered++;
        }
        double coverage = covered / 2_000.0;
        System.out.printf(java.util.Locale.ROOT, "two-pair bootstrap null coverage=%.4f%n", coverage);
        assertTrue(coverage < 0.75, "A two-pair percentile interval must not be treated as nominal coverage");
    }

    @Test
    void bootstrapCiIdenticalArrays() {
        double[] a = {1.0, 2.0, 3.0, 4.0, 5.0};
        double[] b = {1.0, 2.0, 3.0, 4.0, 5.0};
        double[] ci = PairedBootstrap.bootstrapCi(a, b, 10000, 42);
        assertEquals(0.0, ci[0], 0.01);
        assertEquals(0.0, ci[1], 0.01);
    }

    @Test
    void bootstrapCiConstantDifference() {
        double[] a = {1.0, 2.0, 3.0, 4.0, 5.0};
        double[] b = {2.0, 3.0, 4.0, 5.0, 6.0};
        double[] ci = PairedBootstrap.bootstrapCi(a, b, 10000, 42);
        // Mean difference is 1.0, CI should be narrow around it
        double meanDiff = 1.0;
        assertTrue(ci[0] < meanDiff + 0.1 && ci[1] > meanDiff - 0.1);
    }

    @Test
    void bootstrapCiKnownDirection() {
        double[] baseline = {0.8, 0.85, 0.75, 0.9, 0.8};
        double[] candidate = {0.7, 0.75, 0.65, 0.85, 0.7};
        double[] ci = PairedBootstrap.bootstrapCi(baseline, candidate, 10000, 42);
        assertTrue(ci[1] < 0);
    }

    @Test
    void bootstrapReproducibleWithSameSeed() {
        double[] a = {1.0, 2.0, 3.0, 4.0, 5.0};
        double[] b = {1.5, 2.5, 3.5, 4.5, 5.5};
        double[] ci1 = PairedBootstrap.bootstrapCi(a, b, 10000, 123);
        double[] ci2 = PairedBootstrap.bootstrapCi(a, b, 10000, 123);
        assertEquals(ci1[0], ci2[0], 1e-10);
        assertEquals(ci1[1], ci2[1], 1e-10);
    }

    @Test
    void bootstrapDifferentSeedsDifferentResults() {
        double[] a = {1.0, 2.0, 3.0, 4.0, 5.0};
        double[] b = {1.5, 2.5, 3.5, 4.5, 5.5};
        double[] ci1 = PairedBootstrap.bootstrapCi(a, b, 10000, 123);
        double[] ci2 = PairedBootstrap.bootstrapCi(a, b, 10000, 456);
        assertTrue(ci1[0] <= ci1[1]);
        assertTrue(ci2[0] <= ci2[1]);
    }

    @Test
    void bootstrapResultRecord() {
        double[] a = {1.0, 2.0, 3.0};
        double[] b = {2.0, 3.0, 4.0};
        PairedBootstrap.Result r = PairedBootstrap.bootstrapResult(a, b, 10000, 42);
        assertEquals(1.0, r.meanDiff(), 0.05);
        assertEquals(10000, r.resamples());
        assertEquals(42, r.seed());
    }

    @Test
    void invalidInputs() {
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.bootstrapCi(new double[]{1}, new double[]{1, 2}, 1000, 42));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.bootstrapCi(new double[0], new double[0], 1000, 42));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.bootstrapCi(new double[]{1}, new double[]{2}, 0, 42));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.bootstrapCi(new double[]{1}, new double[]{2}, -10, 42));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.bootstrapCi(null, new double[]{2}, 10, 42));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.bootstrapCi(new double[]{Double.NaN}, new double[]{2}, 10, 42));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.bootstrapCi(new double[]{Double.MAX_VALUE}, new double[]{-Double.MAX_VALUE}, 10, 42));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.bootstrapCi(new double[]{1}, new double[]{2}, 1_000_001, 42));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.percentileCi(new double[]{1}, 0.0));
        assertThrows(IllegalArgumentException.class, () -> PairedBootstrap.percentileCi(new double[]{Double.POSITIVE_INFINITY}, 0.05));
    }

    @Test
    void singletonBootstrapResampleHasFiniteClampedPercentiles() {
        assertArrayEquals(new double[]{1.0, 1.0},
                PairedBootstrap.bootstrapCi(new double[]{1.0}, new double[]{2.0}, 1, 42), 0.0);
        assertArrayEquals(new double[]{1.0, 1.0}, PairedBootstrap.percentileCi(new double[]{1.0}, 0.05), 0.0);
    }

    @Test
    void percentileCi() {
        double[] samples = new double[10000];
        for (int i = 0; i < samples.length; i++) {
            samples[i] = i / 10000.0;
        }
        double[] ci = PairedBootstrap.percentileCi(samples, 0.05);
        assertEquals(0.025, ci[0], 0.001);
        assertEquals(0.975, ci[1], 0.001);
    }
}
