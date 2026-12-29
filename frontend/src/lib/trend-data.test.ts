import { describe, expect, it } from "vitest";
import type { TrendPoint } from "@/api/hooks";
import {
  ascendingTrendPoints,
  formatTrendTimestamp,
  formatTrendValue,
  mapTrendPoint,
  summarizeTrend,
  trendChartDomain,
} from "@/lib/trend-data";

function point(value: number | null, recorded_at = "2026-01-01T00:00:00Z"): TrendPoint {
  return { id: `${recorded_at}-${String(value)}`, metric_name: "quality", value, run_id: "run-1", recorded_at };
}

describe("trend data normalization and summaries", () => {
  it("keeps empty data empty and supplies a finite unused chart domain", () => {
    const summary = summarizeTrend([]);
    expect(summary).toMatchObject({ validCount: 0, unavailableCount: 0, min: null, max: null, latest: null });
    expect(trendChartDomain(summary.validValues)).toEqual([0, 1]);
  });

  it("preserves a single zero and provides a non-degenerate finite domain", () => {
    const summary = summarizeTrend([point(0)]);
    expect(summary).toMatchObject({ validValues: [0], validCount: 1, min: 0, max: 0 });
    expect(summary.latest?.value).toBe(0);
    expect(trendChartDomain(summary.validValues)).toEqual([-1, 1]);
    expect(formatTrendValue(0)).toBe("0.0000");
  });

  it("reports all-null observations as unavailable, not as zero", () => {
    const summary = summarizeTrend([point(null), point(null, "2026-01-02T00:00:00Z")]);
    expect(summary).toMatchObject({ validCount: 0, unavailableCount: 2, min: null, max: null, latest: null });
  });

  it("keeps valid values in mixed data and counts each missing or invalid value", () => {
    const summary = summarizeTrend([point(0), point(null), point(3.5)]);
    expect(summary.validValues).toEqual([0, 3.5]);
    expect(summary).toMatchObject({ validCount: 2, unavailableCount: 1, min: 0, max: 3.5 });
  });

  it("pads finite non-constant domains so observations at either extreme remain visible", () => {
    expect(trendChartDomain([0, 1])).toEqual([-0.05, 1.05]);
    expect(trendChartDomain([-1, 1])).toEqual([-1.1, 1.1]);
  });

  it.each([undefined, null, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, "0", {}])(
    "does not normalize invalid API value %s into a number",
    (value) => {
      const mapped = mapTrendPoint({ id: "bad", value });
      expect(mapped.value).toBeNull();
      expect(formatTrendValue(mapped.value)).toBe("N/A");
    },
  );

  it("retains a valid large finite observation without creating an invalid chart domain", () => {
    const value = Number.MAX_VALUE;
    const mapped = mapTrendPoint({ id: "large", metricName: "quality", value, recordedAt: "2026-01-01T00:00:00Z" });
    expect(mapped.value).toBe(value);
    const [min, max] = trendChartDomain([value]);
    expect(Number.isFinite(min)).toBe(true);
    expect(Number.isFinite(max)).toBe(true);
    expect(min).toBeLessThan(max);
  });

  it("uses the latest valid timestamp and sorts chart observations by time", () => {
    const newest = point(8, "2026-01-03T00:00:00Z");
    const points = [newest, point(1, "2026-01-01T00:00:00Z"), point(null, "2026-01-04T00:00:00Z")];
    expect(summarizeTrend(points).latest).toEqual(newest);
    expect(ascendingTrendPoints(points).map((item) => item.recorded_at)).toEqual([
      "2026-01-01T00:00:00Z", "2026-01-03T00:00:00Z", "2026-01-04T00:00:00Z",
    ]);
  });

  it("does not treat an invalid timestamp as the latest observation", () => {
    const summary = summarizeTrend([point(2, "not-a-date")]);
    expect(summary.latest).toBeNull();
    expect(formatTrendTimestamp("not-a-date")).toBe("Time unavailable");
  });
});
