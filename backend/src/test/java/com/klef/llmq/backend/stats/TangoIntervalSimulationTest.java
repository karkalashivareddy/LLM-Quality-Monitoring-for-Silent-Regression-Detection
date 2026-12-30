package com.klef.llmq.backend.stats;

import org.junit.jupiter.api.Test;

import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertTrue;

class TangoIntervalSimulationTest {
    private static final int TRIALS = 10_000;
    private static final double ALPHA = 0.05;
    private static final double TOLERANCE = 0.02;
    private static final double MONTE_CARLO_MARGIN = 3.0 * Math.sqrt(ALPHA * (1.0 - ALPHA) / TRIALS);

    private record Scenario(String name, double lostRate, double gainedRate, boolean nullDifference,
            boolean toleranceBoundary) {}

    @Test
    void seededCoverageAndDecisionRatesAreReportedWithoutChangingScenarios() {
        Scenario[] scenarios = {
                new Scenario("null-low", .03, .03, true, false),
                new Scenario("null-high", .30, .30, true, false),
                new Scenario("boundary-low", .04, .02, false, true),
                new Scenario("boundary-high", .31, .29, false, true),
                new Scenario("effect-low", .11, .01, false, false),
                new Scenario("effect-high", .35, .25, false, false)
        };
        System.out.println("scenario,n,trials,coverage,regressionRate,passRate");
        for (int n : new int[]{50, 100, 500, 1000}) {
            for (int index = 0; index < scenarios.length; index++) {
                Scenario scenario = scenarios[index];
                Random random = new Random(20261230L + 10L * n + index);
                int covered = 0;
                int regression = 0;
                int pass = 0;
                double trueDifference = scenario.gainedRate() - scenario.lostRate();
                for (int trial = 0; trial < TRIALS; trial++) {
                    int lost = 0;
                    int gained = 0;
                    for (int pair = 0; pair < n; pair++) {
                        double draw = random.nextDouble();
                        if (draw < scenario.lostRate()) lost++;
                        else if (draw < scenario.lostRate() + scenario.gainedRate()) gained++;
                    }
                    double[] interval = TangoInterval.confidenceInterval(lost, gained, n, ALPHA);
                    if (interval[0] <= trueDifference && trueDifference <= interval[1]) covered++;
                    double estimate = (double) (gained - lost) / n;
                    boolean adverse = estimate < -TOLERANCE && interval[1] < -TOLERANCE
                            && McNemarTest.exact(lost, gained) <= ALPHA;
                    if (adverse) regression++;
                    if (!adverse && interval[0] >= -TOLERANCE) pass++;
                }
                double regressionRate = (double) regression / TRIALS;
                double passRate = (double) pass / TRIALS;
                System.out.printf(java.util.Locale.ROOT, "%s,%d,%d,%.4f,%.4f,%.4f%n",
                        scenario.name(), n, TRIALS, (double) covered / TRIALS, regressionRate, passRate);
                if (scenario.nullDifference()) {
                    assertTrue(regressionRate <= ALPHA + MONTE_CARLO_MARGIN,
                            scenario.name() + " n=" + n + " false regression=" + regressionRate);
                }
                if (scenario.toleranceBoundary()) {
                    assertTrue(passRate <= ALPHA + MONTE_CARLO_MARGIN,
                            scenario.name() + " n=" + n + " false pass=" + passRate);
                }
            }
        }
    }
}
