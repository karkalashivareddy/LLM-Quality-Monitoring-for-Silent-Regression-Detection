package com.klef.llmq.backend.detect;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class RegressionDetectorTest {
    @Test
    void identicalPairedResultsPassWithinTolerance() {
        double[][] binary = {{1}, {0}, {1}, {1}, {0}};
        double[][] continuous = {{0.8}, {0.7}, {0.9}, {0.8}, {0.75}};
        RegressionDetector.DetectionResult result = detect(binary, binary, continuous, continuous,
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true),
                        new RegressionDetector.MetricConfig("score", false, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.PASS, result.verdict());
        assertEquals(2, result.metrics().size());
        assertEquals(0.0, result.metrics().get(0).diff());
        assertEquals(0.0, result.metrics().get(1).diff());
    }

    @Test
    void pairedBinaryRegressionUsesDiscordantCases() {
        double[][] baseline = new double[30][1];
        double[][] candidate = new double[30][1];
        for (int i = 0; i < baseline.length; i++) baseline[i][0] = 1;
        RegressionDetector.DetectionResult result = detect(baseline, candidate, new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.REGRESSION, result.verdict());
        assertTrue(result.metrics().get(0).pValue() < 0.001);
        assertTrue(result.metrics().get(0).details().contains("b=30 c=0"));
    }

    @Test
    void lowerIsBetterMetricDeclineIsRegression() {
        double[][] baseline = new double[12][1];
        double[][] candidate = new double[12][1];
        for (int i = 0; i < baseline.length; i++) { baseline[i][0] = 100; candidate[i][0] = 150; }
        RegressionDetector.DetectionResult result = detect(new double[0][0], new double[0][0], baseline, candidate,
                List.of(new RegressionDetector.MetricConfig("latency", false, 5, false)));
        assertEquals(RegressionDetector.Verdict.REGRESSION, result.verdict());
    }

    @Test
    void lowerIsBetterMetricImprovementIsImprovement() {
        double[][] baseline = new double[12][1];
        double[][] candidate = new double[12][1];
        for (int i = 0; i < baseline.length; i++) { baseline[i][0] = 100; candidate[i][0] = 50; }
        RegressionDetector.DetectionResult result = detect(new double[0][0], new double[0][0], baseline, candidate,
                List.of(new RegressionDetector.MetricConfig("latency", false, 5, false)));
        assertEquals(RegressionDetector.Verdict.IMPROVEMENT, result.verdict());
    }

    @Test
    void onePairIsInconclusiveAndReportsMoreSamples() {
        RegressionDetector.DetectionResult result = detect(new double[][]{{1}}, new double[][]{{0}},
                new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, result.verdict());
        assertEquals(1, result.samplesNeeded());
    }

    @Test
    void mixedMetricOrderUsesSeparateMatricesCorrectly() {
        double[][] binaryBase = {{1}, {1}, {1}, {1}};
        double[][] binaryCandidate = {{1}, {1}, {1}, {1}};
        double[][] continuousBase = {{1}, {2}, {3}, {4}};
        double[][] continuousCandidate = {{1}, {2}, {3}, {4}};
        var result = detect(binaryBase, binaryCandidate, continuousBase, continuousCandidate,
                List.of(new RegressionDetector.MetricConfig("latency", false, 0.1, false),
                        new RegressionDetector.MetricConfig("accuracy", true, 0.05, true)));
        assertEquals(2, result.metrics().size());
        assertEquals("latency", result.metrics().get(0).name());
        assertEquals(2.5, result.metrics().get(0).baselineValue());
        assertEquals("accuracy", result.metrics().get(1).name());
        assertEquals(1.0, result.metrics().get(1).baselineValue());
    }

    @Test
    void malformedPairingAndNonBinaryInputsAreRejected() {
        assertThrows(IllegalArgumentException.class, () -> detect(new double[][]{{1}}, new double[][]{{1}, {0}},
                new double[0][0], new double[0][0], List.of(new RegressionDetector.MetricConfig("accuracy", true, 0, true))));
        assertThrows(IllegalArgumentException.class, () -> detect(new double[][]{{2}}, new double[][]{{1}},
                new double[0][0], new double[0][0], List.of(new RegressionDetector.MetricConfig("accuracy", true, 0, true))));
    }

    private RegressionDetector.DetectionResult detect(double[][] baselineBinary, double[][] candidateBinary,
            double[][] baselineContinuous, double[][] candidateContinuous, List<RegressionDetector.MetricConfig> metrics) {
        return RegressionDetector.detect(baselineBinary, candidateBinary, baselineContinuous, candidateContinuous,
                new RegressionDetector.GatePolicy(0.05, 0.8, metrics));
    }
}
