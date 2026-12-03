package com.klef.llmq.backend.stats;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.Arrays;

public final class McNemarTest {

    private static final MathContext MC = new MathContext(50, RoundingMode.HALF_EVEN);

    private McNemarTest() {}

    public static double exact(int b, int c) {
        if (b < 0 || c < 0) {
            throw new IllegalArgumentException("Discordant counts must be non-negative");
        }
        int n = b + c;
        if (n == 0) {
            return 1.0;
        }
        int k = Math.min(b, c);
        double p = 2.0 * binomialCdf(k, n, 0.5);
        return Math.min(1.0, p);
    }

    public static double continuityCorrected(int b, int c) {
        if (b < 0 || c < 0) {
            throw new IllegalArgumentException("Discordant counts must be non-negative");
        }
        int n = b + c;
        if (n == 0) {
            return 1.0;
        }
        double chi2 = (Math.abs(b - c) - 1.0) * (Math.abs(b - c) - 1.0) / n;
        return 1.0 - chiSquareCdf(chi2, 1);
    }

    private static double binomialCdf(int k, int n, double p) {
        if (k >= n) {
            return 1.0;
        }
        double sum = 0.0;
        double term = Math.pow(1 - p, n);
        for (int i = 0; i <= k; i++) {
            sum += term;
            if (i < k) {
                term = term * (n - i) / (i + 1) * p / (1 - p);
            }
        }
        return sum;
    }

    private static double chiSquareCdf(double x, int df) {
        if (x <= 0) {
            return 0.0;
        }
        if (df == 1) {
            return erf(Math.sqrt(x / 2.0));
        }
        return incompleteGamma(df / 2.0, x / 2.0);
    }

    private static double erf(double x) {
        double t = 1.0 / (1.0 + 0.3275911 * x);
        double poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
        return 1.0 - poly * Math.exp(-x * x);
    }

    private static double incompleteGamma(double a, double x) {
        if (x <= 0) {
            return 0.0;
        }
        if (x < a + 1) {
            return lowerGammaSeries(a, x);
        } else {
            return 1.0 - upperGammaContinuedFraction(a, x);
        }
    }

    private static double lowerGammaSeries(double a, double x) {
        double sum = 1.0 / a;
        double term = 1.0 / a;
        for (int n = 1; n < 200; n++) {
            term *= x / (a + n);
            sum += term;
            if (Math.abs(term) < Math.abs(sum) * 1e-15) {
                break;
            }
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
            double del = d * c;
            h *= del;
            if (Math.abs(del - 1.0) < 1e-14) {
                break;
            }
        }
        return h * Math.exp(-x + a * Math.log(x) - logGamma(a));
    }

    private static double logGamma(double x) {
        double[] coeff = {
            76.18009172947146, -86.50532032941677, 24.01409824083091,
            -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5
        };
        double y = x;
        double tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
        double ser = 1.000000000190015;
        for (int i = 0; i < 6; i++) {
            ser += coeff[i] / ++y;
        }
        return Math.log(2.5066282746310005 * ser / x) - tmp;
    }

    public static record Result(int b, int c, double exactPValue, double continuityCorrectedPValue) {

        public Result(int b, int c) {
            this(b, c, exact(b, c), continuityCorrected(b, c));
        }
    }
}