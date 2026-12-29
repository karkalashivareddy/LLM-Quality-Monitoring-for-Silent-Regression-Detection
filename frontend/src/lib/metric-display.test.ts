import { describe, expect, it } from "vitest";
import { metricChangeOutcome } from "@/lib/metric-display";

describe("metricChangeOutcome", () => {
  it("uses the declared direction for positive and negative deltas", () => {
    expect(metricChangeOutcome(0.1, true)).toBe("improvement");
    expect(metricChangeOutcome(-0.1, true)).toBe("regression");
    expect(metricChangeOutcome(-0.1, false)).toBe("improvement");
    expect(metricChangeOutcome(0.1, false)).toBe("regression");
  });

  it("keeps zero, invalid and undefined-direction changes neutral", () => {
    expect(metricChangeOutcome(0, true)).toBe("neutral");
    expect(metricChangeOutcome(Number.NaN, true)).toBe("neutral");
    expect(metricChangeOutcome(0.1)).toBe("neutral");
  });
});
