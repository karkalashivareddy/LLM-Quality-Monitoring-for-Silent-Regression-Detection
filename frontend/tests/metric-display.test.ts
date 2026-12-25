import { describe, expect, it } from "vitest";
import { formatMetricChange, formatMetricInterval, formatMetricLevel, formatMetricTolerance, metricDisplaySpec } from "../src/lib/metric-display";

describe("metric presentation units", () => {
  it("formats quality levels and changes as percent and percentage points", () => {
    const spec = metricDisplaySpec({ name: "Answer quality" });
    expect(formatMetricLevel(0.86, spec)).toBe("86.0%");
    expect(formatMetricLevel(0.834, spec)).toBe("83.4%");
    expect(formatMetricChange(-0.07, spec)).toBe("-7.0 pp");
    expect(formatMetricInterval(-0.11, -0.03, spec)).toBe("[-11.0, -3.0] pp");
    expect(formatMetricTolerance(0.03, spec)).toBe("±3.0 pp");
  });

  it("does not infer percentage points from a small latency difference", () => {
    const spec = metricDisplaySpec({ name: "latency_ms" });
    expect(formatMetricLevel(0.4, spec)).toBe("0.4 ms");
    expect(formatMetricChange(-0.4, spec)).toBe("-0.4 ms");
    expect(formatMetricInterval(-1, 0.2, spec)).toBe("[-1.0, 0.2] ms");
    expect(formatMetricTolerance(3, spec)).toBe("±3.0 ms");
  });

  it("keeps unknown continuous units explicit without changing magnitudes", () => {
    const spec = metricDisplaySpec({ name: "embedding_distance" });
    expect(formatMetricLevel(0.4, spec)).toBe("0.400");
    expect(formatMetricChange(-0.4, spec)).toBe("-0.400");
  });
});
