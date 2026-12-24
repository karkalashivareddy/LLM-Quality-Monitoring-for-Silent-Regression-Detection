import { describe, expect, it } from "vitest";
import { calculateObservatoryDemo } from "@/lib/observatory-demo";

describe("calculateObservatoryDemo", () => {
  it("matches the known paired sample means and regression evidence", () => {
    const result = calculateObservatoryDemo();
    expect(result.ciLower).toBeCloseTo(-0.10083333333333332, 12);
    expect(result.ciUpper).toBeCloseTo(-0.08499999999999996, 12);
    expect(result.pValue).toBeCloseTo(0.00004999750012499375, 15);

    expect(result.sampleSize).toBe(24);
    expect(result.baselineMean).toBeCloseTo(0.89625, 10);
    expect(result.candidateMean).toBeCloseTo(0.8033333333, 9);
    expect(result.meanDifference).toBeCloseTo(-0.0929166667, 9);
    expect(result.ciLower).toBeLessThan(result.ciUpper);
    expect(result.ciUpper).toBeLessThan(-result.tolerance);
    expect(result.pValue).toBeLessThan(0.05);
    expect(result.verdict).toBe("REGRESSION");
  });

  it("repeats the seeded analysis exactly and keeps each pair aligned", () => {
    const first = calculateObservatoryDemo();
    const second = calculateObservatoryDemo();

    expect(second).toEqual(first);
    expect(first.differences).toHaveLength(first.sampleSize);
    expect(first.differences[0]).toBeCloseTo(first.observations[0].candidate - first.observations[0].baseline, 12);
    expect(first.bootstrapResamples).toBe(10_000);
    expect(first.permutations).toBe(20_000);
    expect(first.seed).toBe(12_345);
  });
});
