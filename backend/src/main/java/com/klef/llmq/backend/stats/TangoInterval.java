package com.klef.llmq.backend.stats;

/** Tango (1998) score interval for candidate minus baseline in paired binary observations. */
public final class TangoInterval {
    private TangoInterval() {}

    public static double[] confidenceInterval(int lost, int gained, int pairs, double alpha) {
        if (pairs <= 0 || lost < 0 || gained < 0 || lost > pairs - gained
                || !Double.isFinite(alpha) || alpha <= 0.0 || alpha >= 1.0) {
            throw new IllegalArgumentException("Valid paired counts and alpha in (0, 1) are required");
        }
        return interval(lost, gained, pairs, alpha);
    }

    /** Also accepts expected fractional counts when projecting the observed discordance rates. */
    public static double[] intervalAtRates(double lostRate, double gainedRate, int pairs, double alpha) {
        if (pairs <= 0 || !Double.isFinite(lostRate) || !Double.isFinite(gainedRate)
                || lostRate < 0.0 || gainedRate < 0.0 || lostRate + gainedRate > 1.0 + 1e-12
                || !Double.isFinite(alpha) || alpha <= 0.0 || alpha >= 1.0) {
            throw new IllegalArgumentException("Valid discordance rates and alpha in (0, 1) are required");
        }
        return interval(lostRate * pairs, gainedRate * pairs, pairs, alpha);
    }

    private static double[] interval(double lost, double gained, int pairs, double alpha) {
        double estimate = (gained - lost) / pairs;
        double critical = PowerAnalysis.normalQuantile(1.0 - alpha / 2.0);
        double lower = estimate == -1.0 ? -1.0 : boundary(lost, gained, pairs, critical, estimate, -1.0, true);
        double upper = estimate == 1.0 ? 1.0 : boundary(lost, gained, pairs, critical, estimate, 1.0, false);
        return new double[]{lower, upper};
    }

    private static double boundary(double lost, double gained, int pairs, double critical,
            double estimate, double edge, boolean lower) {
        double inside = estimate;
        double outside = edge;
        for (int i = 0; i < 65; i++) {
            double candidate = (inside + outside) / 2.0;
            if (score(lost, gained, pairs, candidate) <= critical) inside = candidate;
            else outside = candidate;
        }
        return lower ? Math.max(-1.0, (inside + outside) / 2.0)
                : Math.min(1.0, (inside + outside) / 2.0);
    }

    private static double score(double lost, double gained, int pairs, double difference) {
        double a = 2.0 * pairs;
        double b = -lost - gained + (2.0 * pairs - gained + lost) * difference;
        double c = -lost * difference * (1.0 - difference);
        double discriminant = Math.max(0.0, b * b - 4.0 * a * c);
        double q21 = (Math.sqrt(discriminant) - b) / (2.0 * a);
        double variance = pairs * (2.0 * q21 + difference * (1.0 - difference));
        double numerator = Math.abs(gained - lost - pairs * difference);
        if (variance <= 0.0) return numerator == 0.0 ? 0.0 : Double.POSITIVE_INFINITY;
        return numerator / Math.sqrt(variance);
    }
}
