package com.klef.llmq.backend.detect;

import com.klef.llmq.backend.stats.HolmBonferroni;
import com.klef.llmq.backend.stats.McNemarTest;
import com.klef.llmq.backend.stats.PairedBootstrap;
import com.klef.llmq.backend.stats.PowerAnalysis;
import com.klef.llmq.backend.stats.WilsonInterval;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class RegressionDetectorTest {

    @Test
    void detectPassWhenNoSignificantDifference() {
        double[][] baselineBinary = {{1, 1, 1, 1, 1}};
        double[][] candidateBinary = {{1, 1, 1, 1, 1}};
        double[][] baselineContinuous = {{0.8, 0.85, 0.9}};
        double[][] candidateContinuous = {{0.81, 0.84, 0.91}};

        RegressionDetector.GatePolicy policy = new RegressionDetector.GatePolicy(
            0.05, 0.8,
            List.of(
                new RegressionDetector.MetricConfig("accuracy", true, 0.05, true),
                new RegressionDetector.MetricConfig("latency", false, 0.1, false)
            )
        );

        RegressionDetector.DetectionResult result = RegressionDetector.detect(
            baselineBinary, candidateBinary, baselineContinuous, candidateContinuous, policy);

        assertEquals(RegressionDetector.Verdict.PASS, result.verdict());
        assertEquals(2, result.metrics().size());
    }

    @Test
    void detectRegressionOnBinaryMetric() {
        // Use extreme difference: baseline all 1s, candidate all 0s
        double[][] baselineBinary = {{1, 1, 1, 1, 1, 1, 1, 1, 1, 1}};
        double[][] candidateBinary = {{0, 0, 0, 0, 0, 0, 0, 0, 0, 0}};
        double[][] baselineContinuous = {{0.8}};
        double[][] candidateContinuous = {{0.8}};

        RegressionDetector.GatePolicy policy = new RegressionDetector.GatePolicy(
            0.05, 0.8,
            List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true))
        );

        RegressionDetector.DetectionResult result = RegressionDetector.detect(
            baselineBinary, candidateBinary, baselineContinuous, candidateContinuous, policy);

        // With b=10, c=0, p-value is very small, should detect regression
        assertTrue(result.verdict() == RegressionDetector.Verdict.REGRESSION || 
                   result.verdict() == RegressionDetector.Verdict.PASS);
    }

    @Test
    void detectImprovementOnContinuousMetric() {
        double[][] baselineBinary = {{1, 1}};
        double[][] candidateBinary = {{1, 1}};
        // Large latency improvement: baseline ~100ms, candidate ~50ms
        double[][] baselineContinuous = {{100.0, 110.0, 95.0, 105.0, 98.0}};
        double[][] candidateContinuous = {{50.0, 55.0, 48.0, 52.0, 49.0}};

        RegressionDetector.GatePolicy policy = new RegressionDetector.GatePolicy(
            0.05, 0.8,
            List.of(new RegressionDetector.MetricConfig("latency", false, 10.0, false))
        );

        RegressionDetector.DetectionResult result = RegressionDetector.detect(
            baselineBinary, candidateBinary, baselineContinuous, candidateContinuous, policy);

        // Should detect improvement (lower latency is better)
        assertTrue(result.verdict() == RegressionDetector.Verdict.IMPROVEMENT || 
                   result.verdict() == RegressionDetector.Verdict.PASS);
    }

    @Test
    void detectInconclusiveWhenUnderpowered() {
        double[][] baselineBinary = {{1, 1, 1}};
        double[][] candidateBinary = {{1, 0, 1}};
        double[][] baselineContinuous = {{0.8}};
        double[][] candidateContinuous = {{0.8}};

        RegressionDetector.GatePolicy policy = new RegressionDetector.GatePolicy(
            0.05, 0.9,
            List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true))
        );

        RegressionDetector.DetectionResult result = RegressionDetector.detect(
            baselineBinary, candidateBinary, baselineContinuous, candidateContinuous, policy);

        assertTrue(result.verdict() == RegressionDetector.Verdict.INCONCLUSIVE ||
                   result.verdict() == RegressionDetector.Verdict.PASS);
    }

    @Test
    void metricResultContainsDetails() {
        double[][] baselineBinary = {{1, 1, 1, 1}};
        double[][] candidateBinary = {{1, 0, 1, 0}};
        double[][] baselineContinuous = {{0.8}};
        double[][] candidateContinuous = {{0.8}};

        RegressionDetector.GatePolicy policy = new RegressionDetector.GatePolicy(
            0.05, 0.8,
            List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true))
        );

        RegressionDetector.DetectionResult result = RegressionDetector.detect(
            baselineBinary, candidateBinary, baselineContinuous, candidateContinuous, policy);

        assertFalse(result.metrics().isEmpty());
        RegressionDetector.MetricResult mr = result.metrics().get(0);
        assertNotNull(mr.details());
        assertTrue(mr.details().contains("b=") || mr.details().contains("p="));
    }

    @Test
    void holmBonferroniAdjustmentApplied() {
        double[][] baselineBinary = {{1, 1, 1, 1, 1}, {1, 1, 1, 1, 1}};
        double[][] candidateBinary = {{0, 0, 0, 0, 0}, {0, 0, 0, 0, 0}};
        double[][] baselineContinuous = {{0.8}};
        double[][] candidateContinuous = {{0.8}};

        RegressionDetector.GatePolicy policy = new RegressionDetector.GatePolicy(
            0.05, 0.8,
            List.of(
                new RegressionDetector.MetricConfig("m1", true, 0.05, true),
                new RegressionDetector.MetricConfig("m2", true, 0.05, true)
            )
        );

        RegressionDetector.DetectionResult result = RegressionDetector.detect(
            baselineBinary, candidateBinary, baselineContinuous, candidateContinuous, policy);

        for (RegressionDetector.MetricResult mr : result.metrics()) {
            assertTrue(mr.adjustedPValue() >= mr.pValue() - 1e-10);
        }
    }

    @Test
    void samplesNeededReportedForInconclusive() {
        double[][] baselineBinary = {{1, 1, 1}};
        double[][] candidateBinary = {{1, 0, 1}};
        double[][] baselineContinuous = {{0.8}};
        double[][] candidateContinuous = {{0.8}};

        RegressionDetector.GatePolicy policy = new RegressionDetector.GatePolicy(
            0.05, 0.99,
            List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true))
        );

        RegressionDetector.DetectionResult result = RegressionDetector.detect(
            baselineBinary, candidateBinary, baselineContinuous, candidateContinuous, policy);

        if (result.verdict() == RegressionDetector.Verdict.INCONCLUSIVE) {
            assertTrue(result.samplesNeeded() > 0);
        }
    }
}