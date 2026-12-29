import type { TrendPoint } from "@/api/hooks";

export interface TrendSummary {
  validValues: number[];
  validCount: number;
  unavailableCount: number;
  min: number | null;
  max: number | null;
  latest: TrendPoint | null;
}

/** Preserve missing/invalid API values as unavailable; never manufacture a zero. */
export function normalizeTrendValue(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function mapTrendPoint(input: unknown): TrendPoint {
  const value = input && typeof input === "object" ? input as Record<string, unknown> : {};
  const metricName = value.metric_name ?? value.metricName;
  const runId = value.run_id ?? value.runId;
  const recordedAt = value.recorded_at ?? value.recordedAt;
  return {
    id: typeof value.id === "string" ? value.id : "",
    metric_name: typeof metricName === "string" ? metricName : "",
    value: normalizeTrendValue(value.value),
    run_id: typeof runId === "string" ? runId : "",
    recorded_at: typeof recordedAt === "string" ? recordedAt : "",
  };
}

export function summarizeTrend(points: readonly TrendPoint[]): TrendSummary {
  const validPoints = points.filter((point): point is TrendPoint & { value: number } =>
    normalizeTrendValue(point.value) !== null);
  const validValues = validPoints.map((point) => point.value);
  const datedPoints = validPoints
    .filter((point) => Number.isFinite(Date.parse(point.recorded_at)))
    .slice()
    .sort((a, b) => Date.parse(b.recorded_at) - Date.parse(a.recorded_at));

  return {
    validValues,
    validCount: validPoints.length,
    unavailableCount: points.length - validPoints.length,
    min: validValues.length ? validValues.reduce((min, value) => Math.min(min, value), Number.POSITIVE_INFINITY) : null,
    max: validValues.length ? validValues.reduce((max, value) => Math.max(max, value), Number.NEGATIVE_INFINITY) : null,
    latest: datedPoints[0] ?? null,
  };
}

/** A finite, non-degenerate domain for valid values, including a single zero. */
export function trendChartDomain(values: readonly number[]): [number, number] {
  const finite = values.filter(Number.isFinite);
  if (finite.length === 0) return [0, 1];

  const min = finite.reduce((value, next) => Math.min(value, next), Number.POSITIVE_INFINITY);
  const max = finite.reduce((value, next) => Math.max(value, next), Number.NEGATIVE_INFINITY);
  if (min !== max) {
    const span = max - min;
    const magnitude = Math.max(Math.abs(min), Math.abs(max), 1);
    const padding = Number.isFinite(span) ? span * 0.05 : magnitude * 0.05;
    const lower = Math.max(-Number.MAX_VALUE, min - padding);
    const upper = Math.min(Number.MAX_VALUE, max + padding);
    return lower < upper ? [lower, upper] : [min, max];
  }

  const padding = min === 0 ? 1 : Math.max(Math.abs(min) * 0.05, Number.MIN_VALUE);
  const lower = Math.max(-Number.MAX_VALUE, min - padding);
  const upper = Math.min(Number.MAX_VALUE, max + padding);
  return lower < upper ? [lower, upper] : [min - Number.MIN_VALUE, max];
}

export function formatTrendValue(value: unknown): string {
  const finite = normalizeTrendValue(value);
  return finite === null ? "N/A" : finite.toFixed(4);
}

export function formatTrendTimestamp(value: unknown): string {
  if (typeof value !== "string") return "Time unavailable";
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toLocaleString() : "Time unavailable";
}

export function ascendingTrendPoints(points: readonly TrendPoint[]): TrendPoint[] {
  return [...points].sort((a, b) => {
    const aTime = Date.parse(a.recorded_at);
    const bTime = Date.parse(b.recorded_at);
    if (!Number.isFinite(aTime) || !Number.isFinite(bTime)) return 0;
    return aTime - bTime;
  });
}
