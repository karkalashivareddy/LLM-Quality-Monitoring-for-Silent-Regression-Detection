package com.klef.llmq.backend.stats;

public final class PowerAnalysis {

    private static final int EXACT_POWER_LIMIT = 2_000;
    private static final int MAX_REQUIRED_N = Integer.MAX_VALUE;
    private static final double[] LANCZOS = {
        0.99999999999980993,
        676.5203681218851,
        -1259.1392167224028,
        771.32342877765313,
        -176.61502916214059,
        12.507343278686905,
        -0.13857109526572012,
        9.9843695780195716e-6,
        1.5056327351493116e-7
    };

    private PowerAnalysis() {}

    /**
     * Estimates two-sided exact McNemar power for small samples by enumerating
     * the total discordance count and conditional outcomes. Above 2,000 pairs,
     * it uses the paired-score normal approximation with the alternative
     * variance. The transition and approximation are documented in the result
     * documentation; this is planning guidance, not a release decision.
     */
    public static double mcNemarPower(int n, double pDiscordant, double oddsRatio, double alpha) {
        validateMcNemarInputs(n, pDiscordant, oddsRatio, alpha);
        if (n <= EXACT_POWER_LIMIT) {
            return exactMcNemarPower(n, pDiscordant, oddsRatio, alpha);
        }
        return approximateMcNemarPower(n, pDiscordant, oddsRatio, alpha);
    }

    public static int mcNemarRequiredN(double pDiscordant, double oddsRatio, double alpha, double power) {
        validateDiscordantProbability(pDiscordant);
        validateOddsRatio(oddsRatio);
        validateAlpha(alpha);
        validateProbability(power, "target power", false);
        if (oddsRatio == 1.0) return MAX_REQUIRED_N;

        int upper = 1;
        while (mcNemarPower(upper, pDiscordant, oddsRatio, alpha) < power) {
            if (upper >= MAX_REQUIRED_N / 2) return MAX_REQUIRED_N;
            upper *= 2;
        }
        int lower = 1;
        while (lower < upper) {
            int middle = lower + (upper - lower) / 2;
            if (mcNemarPower(middle, pDiscordant, oddsRatio, alpha) >= power) upper = middle;
            else lower = middle + 1;
        }
        return lower;
    }

    /** Normal approximation to paired-t power; it does not use noncentral-t tails. */
    public static double pairedTTestPower(int n, double effectSize, double alpha) {
        if (n <= 0 || !Double.isFinite(effectSize) || effectSize <= 0.0) {
            throw new IllegalArgumentException("n and effect size must be positive and finite");
        }
        validateAlpha(alpha);
        double critical = normalQuantile(1.0 - alpha / 2.0);
        return twoSidedNormalPower(effectSize * Math.sqrt(n), 1.0, critical);
    }

    /** Normal approximation to paired-t sample planning; see pairedTTestPower. */
    public static int pairedTTestRequiredN(double effectSize, double alpha, double power) {
        if (!Double.isFinite(effectSize) || effectSize <= 0.0) {
            throw new IllegalArgumentException("effect size must be positive and finite");
        }
        validateAlpha(alpha);
        validateProbability(power, "target power", false);
        double critical = normalQuantile(1.0 - alpha / 2.0);
        double targetZ = normalQuantile((1.0 + power) / 2.0);
        double required = Math.pow((critical + targetZ) / effectSize, 2.0);
        if (!Double.isFinite(required) || required >= Integer.MAX_VALUE) return Integer.MAX_VALUE;
        return Math.max(1, (int) Math.ceil(required));
    }

    public record McNemarResult(double power, int requiredN) {}

    public static McNemarResult mcNemarAnalysis(int n, double pDiscordant, double oddsRatio, double alpha, double targetPower) {
        double power = mcNemarPower(n, pDiscordant, oddsRatio, alpha);
        int requiredN = mcNemarRequiredN(pDiscordant, oddsRatio, alpha, targetPower);
        return new McNemarResult(power, requiredN);
    }

    private static double exactMcNemarPower(int n, double pDiscordant, double oddsRatio, double alpha) {
        double candidateWinProbability = oddsRatio / (1.0 + oddsRatio);
        double totalPower = 0.0;
        for (int discordances = 0; discordances <= n; discordances++) {
            int criticalLow = criticalLowDiscordance(discordances, alpha);
            if (criticalLow < 0) continue;
            double pTotal = binomialPmf(n, discordances, pDiscordant);
            double lower = McNemarTest.binomialCdf(criticalLow, discordances, candidateWinProbability);
            int firstUpper = discordances - criticalLow;
            double upper = 1.0 - McNemarTest.binomialCdf(firstUpper - 1, discordances, candidateWinProbability);
            totalPower += pTotal * (lower + upper);
        }
        return clampProbability(totalPower);
    }

    private static int criticalLowDiscordance(int discordances, double alpha) {
        int maximum = (discordances - 1) / 2;
        if (maximum < 0 || McNemarTest.exact(0, discordances) > alpha) return -1;
        int low = 0;
        int high = maximum;
        while (low < high) {
            int middle = low + (high - low + 1) / 2;
            if (McNemarTest.exact(middle, discordances - middle) <= alpha) low = middle;
            else high = middle - 1;
        }
        return McNemarTest.exact(low, discordances - low) <= alpha ? low : -1;
    }

    private static double approximateMcNemarPower(int n, double pDiscordant, double oddsRatio, double alpha) {
        double directionalBalance = (oddsRatio - 1.0) / (oddsRatio + 1.0);
        double meanDifference = pDiscordant * directionalBalance;
        double alternativeVariance = pDiscordant - meanDifference * meanDifference;
        if (alternativeVariance <= 0.0) alternativeVariance = Math.ulp(1.0);
        double meanZ = Math.sqrt(n) * meanDifference / Math.sqrt(pDiscordant);
        double standardDeviationRatio = Math.sqrt(alternativeVariance / pDiscordant);
        return twoSidedNormalPower(meanZ, standardDeviationRatio,
                normalQuantile(1.0 - alpha / 2.0));
    }

    private static double twoSidedNormalPower(double mean, double standardDeviation, double critical) {
        double lower = normalCdf((-critical - mean) / standardDeviation);
        double upper = 1.0 - normalCdf((critical - mean) / standardDeviation);
        return clampProbability(lower + upper);
    }

    private static double binomialPmf(int n, int k, double p) {
        if (p == 0.0) return k == 0 ? 1.0 : 0.0;
        if (p == 1.0) return k == n ? 1.0 : 0.0;
        double log = logGamma(n + 1.0) - logGamma(k + 1.0) - logGamma(n - k + 1.0)
                + k * Math.log(p) + (n - k) * Math.log1p(-p);
        return Math.exp(log);
    }

    private static double logGamma(double value) {
        double z = value - 1.0;
        double sum = LANCZOS[0];
        for (int i = 1; i < LANCZOS.length; i++) sum += LANCZOS[i] / (z + i);
        double t = z + 7.5;
        return 0.9189385332046727 + (z + 0.5) * Math.log(t) - t + Math.log(sum);
    }

    private static double normalQuantile(double p) {
        if (!Double.isFinite(p) || p <= 0.0 || p >= 1.0) {
            throw new IllegalArgumentException("Probability must be finite and in (0, 1)");
        }
        double[] a = {
            -3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
            1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00
        };
        double[] b = {
            -5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
            6.680131188771972e+01, -1.328068155288572e+01
        };
        double[] c = {
            -7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
            -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00
        };
        double[] d = {
            7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
            3.754408661907416e+00
        };
        double q = p - 0.5;
        if (Math.abs(q) <= 0.42) {
            double r = q * q;
            return q * (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5])
                    / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1.0);
        }
        double tail = q < 0.0 ? p : 1.0 - p;
        double r = Math.sqrt(-2.0 * Math.log(tail));
        double value = (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5])
                / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1.0);
        return q < 0.0 ? value : -value;
    }

    private static double normalCdf(double x) {
        if (x == Double.POSITIVE_INFINITY) return 1.0;
        if (x == Double.NEGATIVE_INFINITY) return 0.0;
        return 0.5 * (1.0 + erf(x / Math.sqrt(2.0)));
    }

    private static double erf(double x) {
        double abs = Math.abs(x);
        double t = 1.0 / (1.0 + 0.3275911 * abs);
        double poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
        return Math.copySign(1.0 - poly * Math.exp(-abs * abs), x);
    }

    private static void validateMcNemarInputs(int n, double pDiscordant, double oddsRatio, double alpha) {
        if (n <= 0) throw new IllegalArgumentException("n must be positive");
        validateDiscordantProbability(pDiscordant);
        validateOddsRatio(oddsRatio);
        validateAlpha(alpha);
    }

    private static void validateDiscordantProbability(double value) {
        if (!Double.isFinite(value) || value <= 0.0 || value > 1.0) {
            throw new IllegalArgumentException("discordant probability must be finite and in (0, 1]");
        }
    }

    private static void validateOddsRatio(double oddsRatio) {
        if (!Double.isFinite(oddsRatio) || oddsRatio <= 0.0) {
            throw new IllegalArgumentException("odds ratio must be positive and finite");
        }
    }

    private static void validateAlpha(double alpha) {
        if (!Double.isFinite(alpha) || alpha <= 0.0 || alpha >= 1.0) {
            throw new IllegalArgumentException("alpha must be finite and in (0, 1)");
        }
    }

    private static void validateProbability(double value, String label, boolean allowZero) {
        if (!Double.isFinite(value) || value < (allowZero ? 0.0 : Double.MIN_VALUE) || value >= 1.0) {
            throw new IllegalArgumentException(label + " must be finite and in (0, 1)");
        }
    }

    private static double clampProbability(double value) {
        return Math.max(0.0, Math.min(1.0, value));
    }
}
