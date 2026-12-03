package com.klef.llmq.backend.stats;

public final class PowerAnalysis {

    private PowerAnalysis() {}

    public static double mcNemarPower(int n, double pDiscordant, double oddsRatio, double alpha) {
        if (n <= 0 || pDiscordant <= 0 || pDiscordant >= 1 || oddsRatio <= 0 || alpha <= 0 || alpha >= 1) {
            throw new IllegalArgumentException("Invalid parameters");
        }
        double zAlpha = normalQuantile(1 - alpha / 2);
        double p0 = pDiscordant / 2;
        double p1 = oddsRatio * p0 / (1 - p0 + oddsRatio * p0);
        double diff = p1 - p0;
        double se = Math.sqrt(p0 * (1 - p0) / n + p1 * (1 - p1) / n);
        double zBeta = diff / se - zAlpha;
        return normalCdf(zBeta);
    }

    public static int mcNemarRequiredN(double pDiscordant, double oddsRatio, double alpha, double power) {
        if (pDiscordant <= 0 || pDiscordant >= 1 || oddsRatio <= 0 || alpha <= 0 || alpha >= 1 || power <= 0 || power >= 1) {
            throw new IllegalArgumentException("Invalid parameters");
        }
        double zAlpha = normalQuantile(1 - alpha / 2);
        double zBeta = normalQuantile(power);
        double p0 = pDiscordant / 2;
        double p1 = oddsRatio * p0 / (1 - p0 + oddsRatio * p0);
        double diff = p1 - p0;
        if (diff <= 0) {
            return Integer.MAX_VALUE;
        }
        double n = (zAlpha + zBeta) * (zAlpha + zBeta) * (p0 * (1 - p0) + p1 * (1 - p1)) / (diff * diff);
        return (int) Math.ceil(n);
    }

    public static double pairedTTestPower(int n, double effectSize, double alpha) {
        if (n <= 0 || alpha <= 0 || alpha >= 1) {
            throw new IllegalArgumentException("Invalid parameters");
        }
        double zAlpha = normalQuantile(1 - alpha / 2);
        double zBeta = effectSize * Math.sqrt(n) - zAlpha;
        return normalCdf(zBeta);
    }

    public static int pairedTTestRequiredN(double effectSize, double alpha, double power) {
        if (effectSize <= 0 || alpha <= 0 || alpha >= 1 || power <= 0 || power >= 1) {
            throw new IllegalArgumentException("Invalid parameters");
        }
        double zAlpha = normalQuantile(1 - alpha / 2);
        double zBeta = normalQuantile(power);
        double n = (zAlpha + zBeta) * (zAlpha + zBeta) / (effectSize * effectSize);
        return (int) Math.ceil(n);
    }

    public static record McNemarResult(double power, int requiredN) {}

    public static McNemarResult mcNemarAnalysis(int n, double pDiscordant, double oddsRatio, double alpha, double targetPower) {
        double power = mcNemarPower(n, pDiscordant, oddsRatio, alpha);
        int requiredN = mcNemarRequiredN(pDiscordant, oddsRatio, alpha, targetPower);
        return new McNemarResult(power, requiredN);
    }

    private static double normalQuantile(double p) {
        if (p <= 0 || p >= 1) {
            throw new IllegalArgumentException("Probability must be in (0, 1)");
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
        double r, val;
        if (Math.abs(q) <= 0.42) {
            r = q * q;
            val = q * (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) /
                  (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1.0);
        } else {
            r = p < 0.5 ? p : 1 - p;
            r = Math.sqrt(-Math.log(r));
            val = (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) /
                  ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1.0);
            if (q < 0) val = -val;
        }
        return val;
    }

    private static double normalCdf(double x) {
        return 0.5 * (1.0 + erf(x / Math.sqrt(2.0)));
    }

    private static double erf(double x) {
        double t = 1.0 / (1.0 + 0.3275911 * Math.abs(x));
        double poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
        double sign = x >= 0 ? 1.0 : -1.0;
        return sign * (1.0 - poly * Math.exp(-x * x));
    }
}