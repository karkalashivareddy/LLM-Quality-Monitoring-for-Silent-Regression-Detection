// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TrendPage } from "@/pages/trend";
import { useTrends } from "@/api/hooks";

vi.mock("@/api/hooks", () => ({ useTrends: vi.fn() }));

function showTrend() {
  return render(
    <MemoryRouter initialEntries={["/projects/project-1/trends"]}>
      <Routes><Route path="/projects/:projectId/trends" element={<TrendPage />} /></Routes>
    </MemoryRouter>,
  );
}

function mockQuery(value: Partial<ReturnType<typeof useTrends>>) {
  vi.mocked(useTrends).mockReturnValue(value as ReturnType<typeof useTrends>);
}

function response(items: Array<{ id: string; metric_name: string; value: number | null; run_id: string; recorded_at: string }>, total: number) {
  return { items, total, page: 1, size: 50, pages: Math.max(1, Math.ceil(total / 50)) };
}

describe("TrendPage states", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("keeps loading separate from empty data", () => {
    mockQuery({ isLoading: true, isError: false });
    showTrend();
    expect(screen.getByText("Loading trend observations")).toBeInTheDocument();
    expect(screen.queryByText("No observations available")).not.toBeInTheDocument();
  });

  it("shows a distinct retry state for API errors", () => {
    const refetch = vi.fn();
    mockQuery({ isLoading: false, isError: true, refetch });
    showTrend();
    expect(screen.getByRole("alert")).toHaveTextContent("Trend data could not be loaded");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("explains an empty response without rendering non-finite values", () => {
    mockQuery({ isLoading: false, isError: false, data: response([], 0) });
    showTrend();
    expect(screen.getByText("No observations available")).toBeInTheDocument();
    expect(screen.queryByText(/Infinity/)).not.toBeInTheDocument();
  });

  it("shows partial data honestly and preserves a real zero", () => {
    mockQuery({
      isLoading: false,
      isError: false,
      data: response([
          { id: "one", metric_name: "quality", value: 0, run_id: "run-one", recorded_at: "2026-01-01T00:00:00Z" },
          { id: "two", metric_name: "quality", value: null, run_id: "run-two", recorded_at: "2026-01-02T00:00:00Z" },
        ], 2),
    });
    showTrend();
    expect(screen.getByText("1 observation has a missing or invalid numeric value and is excluded from the summary and chart.")).toBeInTheDocument();
    expect(screen.getAllByText("0.0000")).toHaveLength(3);
    expect(screen.queryByText(/Infinity/)).not.toBeInTheDocument();
  });

  it("reports additional paginated observations instead of implying a complete summary", () => {
    mockQuery({
      isLoading: false,
      isError: false,
      data: response([{ id: "one", metric_name: "quality", value: 4, run_id: "run-one", recorded_at: "2026-01-01T00:00:00Z" }], 51),
    });
    showTrend();
    expect(screen.getByText(/Summary and chart use the 1 observations on this page/)).toBeInTheDocument();
  });
});
