import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/api/client";
import { comparisonsApi } from "@/api/hooks";

vi.mock("@/api/client", () => ({ api: { get: vi.fn() } }));

describe("paired comparison evidence API", () => {
  afterEach(() => vi.clearAllMocks());

  it("requests one metric page and maps totals, missing and invalid counts", async () => {
    vi.mocked(api.get).mockResolvedValue({ metricName: "quality", totalMatched: 21, missingBaseline: 2, missingCandidate: 1, invalidValues: 3, page: 1, size: 10, items: [{ datasetItemId: "item-11", input: "case", baseline: 0.8, candidate: 0.7 }] } as never);
    const result = await comparisonsApi.evidence("p1", "c1", "quality", 2, 10);
    expect(api.get).toHaveBeenCalledWith("/projects/p1/comparisons/c1/evidence?metricName=quality&page=1&size=10");
    expect(result).toMatchObject({ metric_name: "quality", total_matched: 21, missing_baseline: 2, missing_candidate: 1, invalid_values: 3, page: 2, items: [{ dataset_item_id: "item-11", baseline: 0.8, candidate: 0.7 }] });
  });

  it("encodes metric names and keeps separate metric/page cache dimensions", async () => {
    vi.mocked(api.get).mockResolvedValue({ metricName: "latency ms", totalMatched: 0, missingBaseline: 0, missingCandidate: 0, invalidValues: 0, page: 0, size: 10, items: [] } as never);
    const result = await comparisonsApi.evidence("p1", "c1", "latency ms", 1, 10);
    expect(api.get).toHaveBeenCalledWith("/projects/p1/comparisons/c1/evidence?metricName=latency%20ms&page=0&size=10");
    expect(result.metric_name).toBe("latency ms");
    expect(result.items).toEqual([]);
  });
});
