package com.klef.llmq.backend.stats;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.*;

class TangoIntervalTest {
    // Cross-checked against PropCIs::scoreci.mp (Tango 1998), b=lost, c=gained.
    // https://github.com/cran/PropCIs/blob/master/R/scoreci.mp.R
    @ParameterizedTest
    @CsvSource({
            "100, 15, 0, -0.2328, -0.0931",
            "100, 25, 0, -0.3430, -0.1755",
            "500, 50, 0, -0.1294, -0.0767",
            "1000, 50, 0, -0.0653, -0.0381",
            "100, 1, 0, -0.0545, 0.0274",
            "100, 0, 0, -0.0370, 0.0370",
            "100, 10, 10, -0.0922, 0.0922"
    })
    void agreesWithIndependentScoreInterval(int pairs, int lost, int gained, double lower, double upper) {
        double[] interval = TangoInterval.confidenceInterval(lost, gained, pairs, 0.05);
        assertEquals(lower, interval[0], 0.001);
        assertEquals(upper, interval[1], 0.001);
    }

    @Test
    void extremeAndSmallSamplesStayFiniteAndBounded() {
        for (int pairs : new int[]{1, 2, 100}) {
            for (int lost = 0; lost <= pairs; lost++) {
                int gained = pairs - lost;
                double[] interval = TangoInterval.confidenceInterval(lost, gained, pairs, 0.05);
                assertTrue(Double.isFinite(interval[0]) && Double.isFinite(interval[1]));
                assertTrue(interval[0] >= -1.0 && interval[0] <= interval[1] && interval[1] <= 1.0);
            }
            double[] unchanged = TangoInterval.confidenceInterval(0, 0, pairs, 0.05);
            assertTrue(Double.isFinite(unchanged[0]) && Double.isFinite(unchanged[1]));
        }
    }

    @Test
    void invalidCountsAndAlphaAreRejected() {
        assertThrows(IllegalArgumentException.class, () -> TangoInterval.confidenceInterval(1, 1, 1, 0.05));
        assertThrows(IllegalArgumentException.class, () -> TangoInterval.confidenceInterval(0, 0, 0, 0.05));
        assertThrows(IllegalArgumentException.class, () -> TangoInterval.confidenceInterval(0, 0, 1, Double.NaN));
    }
}
