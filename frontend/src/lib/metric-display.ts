export interface MetricDisplayInput {
  name: string;
  is_binary?: boolean;
}

export interface MetricDisplaySpec {
  scale: number;
  levelUnit: string;
  changeUnit: string;
  percentage: boolean;
  decimals: number;
}

export function metricChangeOutcome(delta: number, higherIsBetter?: boolean): "improvement" | "regression" | "neutral" {
  if (!Number.isFinite(delta) || delta === 0 || higherIsBetter === undefined) return "neutral";
  const improved = higherIsBetter ? delta > 0 : delta < 0;
  return improved ? "improvement" : "regression";
}

const percentageMetricNames = new Set([
  "accuracy",
  "answer_quality",
  "quality",
  "exact_match",
  "token_f1",
]);

export function metricDisplaySpec(metric: MetricDisplayInput): MetricDisplaySpec {
  const name = metric.name.trim().toLowerCase().replace(/[\s-]+/g, "_");
  const percentage = metric.is_binary === true
    || percentageMetricNames.has(name)
    || /(?:^|_)(?:accuracy|quality|rate|score)$/.test(name);
  if (percentage) return { scale: 100, levelUnit: "%", changeUnit: " pp", percentage: true, decimals: 1 };
  if (name === "latency_ms" || name.endsWith("_latency_ms")) {
    return { scale: 1, levelUnit: " ms", changeUnit: " ms", percentage: false, decimals: 1 };
  }
  return { scale: 1, levelUnit: "", changeUnit: "", percentage: false, decimals: 3 };
}

export function formatMetricLevel(value: number, spec: MetricDisplaySpec): string {
  if (!Number.isFinite(value)) return "Unavailable";
  const decimals = spec.decimals;
  return `${(value * spec.scale).toFixed(decimals)}${spec.levelUnit}`;
}

export function formatMetricChange(value: number, spec: MetricDisplaySpec): string {
  if (!Number.isFinite(value)) return "Unavailable";
  const scaled = value * spec.scale;
  const decimals = spec.percentage ? 1 : spec.decimals;
  return `${scaled > 0 ? "+" : ""}${scaled.toFixed(decimals)}${spec.changeUnit}`;
}

export function formatMetricTolerance(value: number, spec: MetricDisplaySpec): string {
  if (!Number.isFinite(value)) return "Unavailable";
  const decimals = spec.percentage ? 1 : spec.decimals;
  return `\u00b1${Math.abs(value * spec.scale).toFixed(decimals)}${spec.changeUnit}`;
}

export function formatMetricInterval(lower: number, upper: number, spec: MetricDisplaySpec): string {
  if (!Number.isFinite(lower) || !Number.isFinite(upper) || lower > upper) return "Unavailable";
  const decimals = spec.percentage ? 1 : spec.decimals;
  return `[${(lower * spec.scale).toFixed(decimals)}, ${(upper * spec.scale).toFixed(decimals)}]${spec.changeUnit}`;
}
