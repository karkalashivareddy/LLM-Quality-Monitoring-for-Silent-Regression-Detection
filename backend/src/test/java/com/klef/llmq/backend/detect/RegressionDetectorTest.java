package com.klef.llmq.backend.detect;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import com.klef.llmq.backend.stats.TangoInterval;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class RegressionDetectorTest {
    @ParameterizedTest
    @CsvSource({"100, 15", "100, 25", "500, 50", "1000, 50"})
    void clearPairedBinaryLossesAreRegressions(int pairs, int lost) {
        double[][] baseline = new double[pairs][1];
        double[][] candidate = new double[pairs][1];
        for (int i = 0; i < lost; i++) baseline[i][0] = 1;
        var result = detect(baseline, candidate, new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.02, true)));
        assertEquals(RegressionDetector.Verdict.REGRESSION, result.verdict(),
                () -> "n=" + pairs + ", lost=" + lost + ", upper=" + result.metrics().get(0).ciUpper());
    }

    @ParameterizedTest
    @CsvSource({
            "100, 0, 15, IMPROVEMENT",
            "100, 0, 0, INCONCLUSIVE",
            "200, 0, 0, PASS",
            "10, 2, 0, INCONCLUSIVE"
    })
    void pairedBinaryVerdictsUseScoreEvidence(int pairs, int lost, int gained,
            RegressionDetector.Verdict expected) {
        double[][] baseline = new double[pairs][1];
        double[][] candidate = new double[pairs][1];
        for (int i = 0; i < lost; i++) baseline[i][0] = 1;
        for (int i = lost; i < lost + gained; i++) candidate[i][0] = 1;
        var result = detect(baseline, candidate, new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.02, true)));
        assertEquals(expected, result.verdict());
    }

    @Test
    void additionalPairsEstimateReachesTheBinaryPassBoundary() {
        double[][] unchanged = new double[100][1];
        var result = detect(unchanged, unchanged, new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.02, true)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, result.verdict());
        int total = 100 + result.samplesNeeded();
        assertTrue(total > 100 && total < Integer.MAX_VALUE);
        double[][] enough = new double[total][1];
        assertEquals(RegressionDetector.Verdict.PASS,
                detect(enough, enough, new double[0][0], new double[0][0],
                        List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.02, true))).verdict());
        double[][] justShort = new double[total - 1][1];
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE,
                detect(justShort, justShort, new double[0][0], new double[0][0],
                        List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.02, true))).verdict());
    }

    @Test
    void defaultPolicyCanPassBeforeTheFiveThousandPairLimit() {
        int pairs = 200;
        double[][] binary = new double[pairs][1];
        double[][] baselineLatency = new double[pairs][1];
        double[][] candidateLatency = new double[pairs][1];
        for (int i = 0; i < pairs; i++) {
            binary[i][0] = 1;
            baselineLatency[i][0] = 100 + i % 7;
            candidateLatency[i][0] = baselineLatency[i][0] + (i % 2 == 0 ? 1 : -1);
        }
        var result = detect(binary, binary, baselineLatency, candidateLatency,
                List.of(new RegressionDetector.MetricConfig("exact_match", true, 0.05, true),
                        new RegressionDetector.MetricConfig("latency_ms", false, 100.0, false)));
        assertEquals(RegressionDetector.Verdict.PASS, result.verdict());
        assertTrue(pairs < 5_000);
    }

    @Test
    void continuousNonInferiorityNeedsOneHundredPairsEvenWithANarrowInterval() {
        double[][] baseline = new double[100][1];
        double[][] candidate = new double[100][1];
        for (int i = 0; i < 100; i++) {
            baseline[i][0] = 100 + i % 7;
            candidate[i][0] = baseline[i][0] + (i % 2 == 0 ? 1 : -1);
        }
        double[][] shortBaseline = java.util.Arrays.copyOf(baseline, 99);
        double[][] shortCandidate = java.util.Arrays.copyOf(candidate, 99);
        var shortResult = detect(new double[0][0], new double[0][0], shortBaseline, shortCandidate,
                List.of(new RegressionDetector.MetricConfig("latency_ms", false, 5.0, false)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, shortResult.verdict());
        assertTrue(shortResult.metrics().get(0).ciUpper() < 5.0);
        assertTrue(shortResult.samplesNeeded() >= 1);

        var sufficient = detect(new double[0][0], new double[0][0], baseline, candidate,
                List.of(new RegressionDetector.MetricConfig("latency_ms", false, 5.0, false)));
        assertEquals(RegressionDetector.Verdict.PASS, sufficient.verdict());
    }

    @Test
    void binarySampleEstimateUsesObservedNonzeroDiscordanceRate() {
        double[][] baseline = new double[100][1];
        double[][] candidate = new double[100][1];
        baseline[0][0] = 1;
        var result = detect(baseline, candidate, new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, result.verdict());
        int total = 100 + result.samplesNeeded();
        assertTrue(total > 100 && total < Integer.MAX_VALUE);
        assertTrue(TangoInterval.intervalAtRates(.01, 0.0, total, .05)[0] >= -.05);
        assertTrue(TangoInterval.intervalAtRates(.01, 0.0, total - 1, .05)[0] < -.05);
    }

    @Test
    void identicalPairedResultsAreInconclusiveWhenEvidenceIsTooSmall() {
        double[][] binary = {{1}, {0}, {1}, {1}, {0}};
        double[][] continuous = {{0.8}, {0.7}, {0.9}, {0.8}, {0.75}};
        RegressionDetector.DetectionResult result = detect(binary, binary, continuous, continuous,
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true),
                        new RegressionDetector.MetricConfig("score", false, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, result.verdict());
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
        assertEquals(Integer.MAX_VALUE, result.samplesNeeded());
    }

    @Test
    void identicalBinaryPairsPassOnlyAfterFamilywiseBoundIsNarrowEnough() {
        double[][] baseline = new double[3_100][1];
        double[][] candidate = new double[3_100][1];
        for (int i = 0; i < baseline.length; i++) {
            baseline[i][0] = 1;
            candidate[i][0] = 1;
        }
        var result = detect(baseline, candidate, new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("accuracy", true, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.PASS, result.verdict());
        assertTrue(result.metrics().get(0).ciLower() >= -0.05);
        assertTrue(result.metrics().get(0).ciUpper() <= 0.05);
    }

    @Test
    void continuousDegenerateEvidenceCannotPass() {
        double[][] baseline = {{0.8}, {0.8}, {0.8}, {0.8}};
        double[][] candidate = {{0.8}, {0.8}, {0.8}, {0.8}};
        var result = detect(new double[0][0], new double[0][0], baseline, candidate,
                List.of(new RegressionDetector.MetricConfig("quality", false, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, result.verdict());
    }

    @Test
    void lowerIsBetterNonInferiorityUsesTheUpperBound() {
        double[][] baseline = new double[30][1];
        double[][] candidate = new double[30][1];
        for (int i = 0; i < baseline.length; i++) {
            baseline[i][0] = 100 + i;
            candidate[i][0] = baseline[i][0] + (i % 2 == 0 ? -1 : 1);
        }
        var result = detect(new double[0][0], new double[0][0], baseline, candidate,
                List.of(new RegressionDetector.MetricConfig("latency", false, 5.0, false)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, result.verdict());
        assertTrue(result.metrics().get(0).ciUpper() <= 5.0);
        assertTrue(result.samplesNeeded() >= 70);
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

    @Test
    void invalidPolicyValuesAndDuplicateMetricNamesAreRejected() {
        assertThrows(IllegalArgumentException.class, () -> RegressionDetector.detect(new double[0][0], new double[0][0],
                new double[0][0], new double[0][0], new RegressionDetector.GatePolicy(Double.NaN, 0.8,
                        List.of(new RegressionDetector.MetricConfig("quality", false, 0.05, true)))));
        assertThrows(IllegalArgumentException.class, () -> detect(new double[0][0], new double[0][0], new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("quality", true, 1.1, true))));
        assertThrows(IllegalArgumentException.class, () -> detect(new double[][]{{1}}, new double[][]{{1}}, new double[][]{{}}, new double[][]{{}},
                List.of(new RegressionDetector.MetricConfig("quality", true, 0.05, true),
                        new RegressionDetector.MetricConfig("quality", false, 0.05, true))));
    }

    @Test
    void emptyPairedObservationsAreReportedAsInconclusiveWithAConcreteMinimum() {
        var result = detect(new double[0][0], new double[0][0], new double[0][0], new double[0][0],
                List.of(new RegressionDetector.MetricConfig("quality", false, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, result.verdict());
        assertEquals(100, result.samplesNeeded());
        assertTrue(result.metrics().get(0).details().startsWith("No paired observations"));
    }

    @Test
    void rejectsNullPolicyMalformedRowsAndNonFinitePairedValues() {
        assertThrows(IllegalArgumentException.class, () -> RegressionDetector.detect(
                new double[0][0], new double[0][0], new double[0][0], new double[0][0], null));
        var binaryPolicy = new RegressionDetector.GatePolicy(0.05, 0.8,
                List.of(new RegressionDetector.MetricConfig("ok", true, 0.05, true)));
        assertThrows(IllegalArgumentException.class, () -> RegressionDetector.detect(null, new double[0][0],
                new double[0][0], new double[0][0], binaryPolicy));
        assertThrows(IllegalArgumentException.class, () -> RegressionDetector.detect(new double[][]{{1, 0}},
                new double[][]{{1, 0}}, new double[0][0], new double[0][0], binaryPolicy));
        assertThrows(IllegalArgumentException.class, () -> RegressionDetector.detect(new double[][]{{Double.NaN}},
                new double[][]{{1}}, new double[0][0], new double[0][0], binaryPolicy));
        assertThrows(IllegalArgumentException.class, () -> RegressionDetector.detect(new double[0][0], new double[0][0],
                new double[][]{{Double.MAX_VALUE}}, new double[][]{{-Double.MAX_VALUE}},
                new RegressionDetector.GatePolicy(0.05, 0.8,
                        List.of(new RegressionDetector.MetricConfig("score", false, 0.05, true)))));
    }

    @Test
    void nonInferiorityAndAdditionalSampleBranchesKeepDirectionAndPowerConsistent() {
        var higherIsBetter = detect(new double[0][0], new double[0][0],
                new double[][]{{1}, {2}, {3}, {4}}, new double[][]{{0}, {1}, {2}, {3}},
                List.of(new RegressionDetector.MetricConfig("quality", false, 0.05, true)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, higherIsBetter.verdict());
        assertTrue(higherIsBetter.samplesNeeded() > 0);
        var lowerIsBetter = detect(new double[0][0], new double[0][0],
                new double[][]{{1}, {2}, {3}, {4}}, new double[][]{{0}, {2}, {1}, {3}},
                List.of(new RegressionDetector.MetricConfig("latency", false, 0.05, false)));
        assertEquals(RegressionDetector.Verdict.INCONCLUSIVE, lowerIsBetter.verdict());
        assertTrue(lowerIsBetter.samplesNeeded() >= 96);
    }

    private RegressionDetector.DetectionResult detect(double[][] baselineBinary, double[][] candidateBinary,
            double[][] baselineContinuous, double[][] candidateContinuous, List<RegressionDetector.MetricConfig> metrics) {
        return RegressionDetector.detect(baselineBinary, candidateBinary, baselineContinuous, candidateContinuous,
                new RegressionDetector.GatePolicy(0.05, 0.8, metrics));
    }
}
