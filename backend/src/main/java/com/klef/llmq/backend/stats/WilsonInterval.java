package com.klef.llmq.backend.stats;

public final class WilsonInterval {

    private WilsonInterval() {}

    public static double[] wilson95(int successes, int trials) {
        return wilson(successes, trials, 1.959963984540054);
    }

    public static double[] wilson(int successes, int trials, double z) {
        if (trials <= 0) {
            throw new IllegalArgumentException("Trials must be positive");
        }
        if (successes < 0 || successes > trials) {
            throw new IllegalArgumentException("Successes must be between 0 and trials");
        }
        double p = (double) successes / trials;
        double z2 = z * z;
        double denom = 1.0 + z2 / trials;
        double centre = (p + z2 / (2.0 * trials)) / denom;
        double halfWidth = z * Math.sqrt(p * (1.0 - p) / trials + z2 / (4.0 * trials * trials)) / denom;
        double lower = Math.max(0.0, centre - halfWidth);
        double upper = Math.min(1.0, centre + halfWidth);
        return new double[]{lower, upper};
    }

    public static record Result(double lower, double upper, double centre, int successes, int trials) {}

    public static Result wilsonResult(int successes, int trials) {
        return wilsonResult(successes, trials, 1.959963984540054);
    }

    public static Result wilsonResult(int successes, int trials, double z) {
        double[] ci = wilson(successes, trials, z);
        double p = (double) successes / trials;
        return new Result(ci[0], ci[1], p, successes, trials);
    }
}