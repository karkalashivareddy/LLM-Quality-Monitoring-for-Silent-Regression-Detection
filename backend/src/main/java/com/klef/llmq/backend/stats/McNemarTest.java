package com.klef.llmq.backend.stats;

public final class McNemarTest {

    private static final int MAX_BETA_ITERATIONS = 10_000;
    private static final double BETA_EPSILON = 3.0e-14;
    private static final double BETA_FLOOR = 1.0e-300;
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

    private McNemarTest() {}

    /**
     * Exact two-sided conditional McNemar test. The binomial CDF is evaluated
     * through the regularized incomplete beta function, avoiding the 0.5^n
     * underflow of a direct probability recurrence.
     */
    public static double exact(int b, int c) {
        if (b < 0 || c < 0) {
            throw new IllegalArgumentException("Discordant counts must be non-negative");
        }
        long n = (long) b + c;
        if (n == 0 || Math.abs((long) b - c) <= 1) {
            return 1.0;
        }
        int k = Math.min(b, c);
        double lowerTail = regularizedBeta(0.5, n - k, k + 1.0);
        return Math.min(1.0, 2.0 * lowerTail);
    }

    public static double continuityCorrected(int b, int c) {
        if (b < 0 || c < 0) {
            throw new IllegalArgumentException("Discordant counts must be non-negative");
        }
        long n = (long) b + c;
        if (n == 0) {
            return 1.0;
        }
        double difference = Math.abs((long) b - c);
        double correctedDifference = Math.max(0.0, difference - 1.0);
        double chi2 = correctedDifference * correctedDifference / n;
        return 1.0 - chiSquareCdf(chi2, 1);
    }

    /** P(X <= k) for X ~ Binomial(n, p), using I_(1-p)(n-k, k+1). */
    static double binomialCdf(int k, long n, double p) {
        if (n < 0 || k < 0 || !Double.isFinite(p) || p < 0.0 || p > 1.0) {
            throw new IllegalArgumentException("Invalid binomial parameters");
        }
        if (k >= n) return 1.0;
        if (p == 0.0) return 1.0;
        if (p == 1.0) return 0.0;
        return regularizedBeta(1.0 - p, n - k, k + 1.0);
    }

    private static double regularizedBeta(double x, double a, double b) {
        if (!Double.isFinite(x) || !Double.isFinite(a) || !Double.isFinite(b)
                || a <= 0.0 || b <= 0.0 || x < 0.0 || x > 1.0) {
            throw new IllegalArgumentException("Invalid incomplete beta parameters");
        }
        if (x == 0.0) return 0.0;
        if (x == 1.0) return 1.0;

        double logFront = logGamma(a + b) - logGamma(a) - logGamma(b)
                + a * Math.log(x) + b * Math.log1p(-x);
        double front = Math.exp(logFront);
        double result;
        if (x < (a + 1.0) / (a + b + 2.0)) {
            result = front * betaFraction(a, b, x) / a;
        } else {
            result = 1.0 - front * betaFraction(b, a, 1.0 - x) / b;
        }
        return Math.max(0.0, Math.min(1.0, result));
    }

    private static double betaFraction(double a, double b, double x) {
        double qab = a + b;
        double qap = a + 1.0;
        double qam = a - 1.0;
        double c = 1.0;
        double d = 1.0 - qab * x / qap;
        if (Math.abs(d) < BETA_FLOOR) d = BETA_FLOOR;
        d = 1.0 / d;
        double h = d;

        for (int m = 1; m <= MAX_BETA_ITERATIONS; m++) {
            int m2 = 2 * m;
            double aa = m * (b - m) * x / ((qam + m2) * (a + m2));
            d = 1.0 + aa * d;
            if (Math.abs(d) < BETA_FLOOR) d = BETA_FLOOR;
            c = 1.0 + aa / c;
            if (Math.abs(c) < BETA_FLOOR) c = BETA_FLOOR;
            d = 1.0 / d;
            h *= d * c;

            aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
            d = 1.0 + aa * d;
            if (Math.abs(d) < BETA_FLOOR) d = BETA_FLOOR;
            c = 1.0 + aa / c;
            if (Math.abs(c) < BETA_FLOOR) c = BETA_FLOOR;
            d = 1.0 / d;
            double delta = d * c;
            h *= delta;
            if (Math.abs(delta - 1.0) <= BETA_EPSILON) return h;
        }
        throw new ArithmeticException("Incomplete beta calculation did not converge");
    }

    private static double logGamma(double value) {
        if (value <= 0.0 || !Double.isFinite(value)) {
            throw new IllegalArgumentException("Gamma input must be finite and positive");
        }
        double z = value - 1.0;
        double sum = LANCZOS[0];
        for (int i = 1; i < LANCZOS.length; i++) {
            sum += LANCZOS[i] / (z + i);
        }
        double t = z + 7.5;
        return 0.9189385332046727 + (z + 0.5) * Math.log(t) - t + Math.log(sum);
    }

    private static double chiSquareCdf(double x, int df) {
        if (x <= 0) return 0.0;
        if (df == 1) return erf(Math.sqrt(x / 2.0));
        return incompleteGamma(df / 2.0, x / 2.0);
    }

    private static double erf(double x) {
        double t = 1.0 / (1.0 + 0.3275911 * x);
        double poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
        return 1.0 - poly * Math.exp(-x * x);
    }

    private static double incompleteGamma(double a, double x) {
        if (x <= 0) return 0.0;
        if (x < a + 1) return lowerGammaSeries(a, x);
        return 1.0 - upperGammaContinuedFraction(a, x);
    }

    private static double lowerGammaSeries(double a, double x) {
        double sum = 1.0 / a;
        double term = 1.0 / a;
        for (int n = 1; n < 200; n++) {
            term *= x / (a + n);
            sum += term;
            if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
        }
        return sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
    }

    private static double upperGammaContinuedFraction(double a, double x) {
        double b = x + 1.0 - a;
        double c = 1.0 / 1e-30;
        double d = 1.0 / b;
        double h = d;
        for (int i = 1; i < 200; i++) {
            double an = -i * (i - a);
            b += 2.0;
            d = an * d + b;
            if (Math.abs(d) < 1e-30) d = 1e-30;
            c = b + an / c;
            if (Math.abs(c) < 1e-30) c = 1e-30;
            d = 1.0 / d;
            double delta = d * c;
            h *= delta;
            if (Math.abs(delta - 1.0) < 1e-14) break;
        }
        return h * Math.exp(-x + a * Math.log(x) - logGamma(a));
    }

    public static record Result(int b, int c, double exactPValue, double continuityCorrectedPValue) {
        public Result(int b, int c) {
            this(b, c, exact(b, c), continuityCorrected(b, c));
        }
    }
}
