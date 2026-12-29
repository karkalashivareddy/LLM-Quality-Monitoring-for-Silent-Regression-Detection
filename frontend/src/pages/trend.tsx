"use client";

import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { useTrendMetrics, useTrends } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ascendingTrendPoints,
  formatTrendTimestamp,
  formatTrendValue,
  summarizeTrend,
  trendChartDomain,
} from "@/lib/trend-data";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { CartesianGrid, Cell, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";

export function TrendPage() {
  const { projectId, metricName } = useParams<{ projectId: string; metricName: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedObservationId, setSelectedObservationId] = useState<string | null>(null);
  const requestedPage = Number(searchParams.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const invalidRange = Boolean(from && to && from > to);
  const { data: trends, isLoading, isError, refetch } = useTrends(projectId ?? "", metricName, page, 50,
    invalidRange ? undefined : from, invalidRange ? undefined : to);
  const metricCatalog = useTrendMetrics(projectId ?? "");

  if (isLoading || (!metricName && metricCatalog.isLoading)) {
    return (
      <div className="flex min-h-64 items-center justify-center" role="status" aria-live="polite">
        <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
        <span className="sr-only">Loading trend observations</span>
      </div>
    );
  }

  if (isError) {
    return (
      <Card role="alert" className="mx-auto max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><AlertTriangle className="size-5 text-warning" aria-hidden="true" /> Trend data could not be loaded</CardTitle>
          <CardDescription>The observations may be temporarily unavailable. Try again.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => void refetch()}><RefreshCw className="size-4" aria-hidden="true" /> Retry</Button>
        </CardContent>
      </Card>
    );
  }

  const trendPoints = (trends?.items ?? []).filter((point) => !metricName || point.metric_name === metricName);
  const totalCount = trends?.total ?? trendPoints.length;
  const summary = summarizeTrend(trendPoints);
  const chartPoints = ascendingTrendPoints(trendPoints)
    .filter((point) => Number.isFinite(Date.parse(point.recorded_at)))
    .map((point) => ({ ...point, time_ms: Date.parse(point.recorded_at) }));
  const chartValueCount = chartPoints.filter((point) => point.value !== null).length;
  const plottedPoints = chartPoints.filter((point): point is typeof point & { value: number } => point.value !== null);
  const chartTimes = chartPoints.map((point) => point.time_ms);
  const timeDomain: [number, number] = chartTimes.length
    ? [Math.min(...chartTimes) - (chartTimes.length === 1 ? 86_400_000 : 0),
       Math.max(...chartTimes) + (chartTimes.length === 1 ? 86_400_000 : 0)]
    : [0, 1];
  const metrics = metricCatalog.data ?? [];
  const metricNames = metrics.map((metric) => metric.name);
  const selectedMetric = metrics.find((metric) => metric.name === metricName);
  const onlyMissingValues = trendPoints.length > 0 && summary.validCount === 0;
  const isPaged = totalCount > trendPoints.length;
  const totalPages = Math.max(1, trends?.pages ?? 1);
  const changePage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams);
    if (nextPage === 1) params.delete("page"); else params.set("page", String(nextPage));
    setSearchParams(params);
    setSelectedObservationId(null);
  };
  const changeRange = (name: "from" | "to", value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(name, value); else params.delete(name);
    params.delete("page");
    setSearchParams(params);
    setSelectedObservationId(null);
  };

  return (
    <div className="space-y-6">
      <header className="relative overflow-hidden border-b border-border pb-5">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 opacity-30 md:block" style={{ backgroundImage: "repeating-radial-gradient(ellipse at 80% 60%, transparent 0 12px, var(--color-primary) 13px, transparent 14px 23px)", maskImage: "linear-gradient(to left, black, transparent)" }} />
        <h1 className="font-display text-3xl font-bold">{metricName ? `Trend: ${metricName}` : "Trends"}</h1>
        {metricName && <p className="mt-1 text-sm text-muted-foreground">{selectedMetric?.unit ?? "Unit not declared"} · {selectedMetric?.higher_is_better === null || selectedMetric?.higher_is_better === undefined ? "Direction not declared" : selectedMetric.higher_is_better ? "Higher is better" : "Lower is better"}</p>}
        <p className="text-muted-foreground">
          {trendPoints.length === totalCount
            ? `${totalCount} observation${totalCount === 1 ? "" : "s"}`
            : `Showing ${trendPoints.length} of ${totalCount} observations`}
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-3 border border-border bg-card p-3" aria-label="Trend controls">
        {metricName && <label className="min-w-40 flex-1 text-xs font-medium text-muted-foreground">Metric
          <select className="mt-1 h-10 w-full border border-input bg-background px-2 text-sm text-foreground" value={metricName} onChange={(event) => navigate(`/projects/${projectId}/trends/${encodeURIComponent(event.target.value)}`)}>
            {!metricNames.includes(metricName) && <option value={metricName}>{metricName}</option>}
            {metricNames.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>}
        <label className="text-xs font-medium text-muted-foreground">From
          <input type="date" aria-label="From date" className="mt-1 block h-10 border border-input bg-background px-2 text-sm text-foreground" value={from ?? ""} onChange={(event) => changeRange("from", event.target.value)} />
        </label>
        <label className="text-xs font-medium text-muted-foreground">To
          <input type="date" aria-label="To date" className="mt-1 block h-10 border border-input bg-background px-2 text-sm text-foreground" value={to ?? ""} onChange={(event) => changeRange("to", event.target.value)} />
        </label>
        {(from || to) && <Button variant="outline" size="sm" onClick={() => { setSearchParams({}); setSelectedObservationId(null); }}>Clear range</Button>}
      </div>
      {invalidRange && <p role="alert" className="border border-destructive/40 p-3 text-sm text-destructive">From date must be on or before To date.</p>}

      {summary.unavailableCount > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-foreground" role="status">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <p>{summary.unavailableCount} observation{summary.unavailableCount === 1 ? " has" : "s have"} a missing or invalid numeric value and {summary.unavailableCount === 1 ? "is" : "are"} excluded from the summary and chart.</p>
        </div>
      )}

      {isPaged && (
        <p className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground" role="status">
          Summary and chart use {trendPoints.length} observation{trendPoints.length === 1 ? "" : "s"} on this page; {totalCount - trendPoints.length} additional observations are not included.
        </p>
      )}

      {metricName && totalPages > 1 && (
        <nav aria-label="Trend observation pages" className="flex flex-wrap items-center justify-end gap-2 text-sm">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous page</Button>
          <span aria-live="polite">Page {page} of {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>Next page</Button>
        </nav>
      )}

      {invalidRange ? null : !metricName && metricCatalog.isError ? (
        <Card role="alert"><CardHeader><CardTitle>Metric list unavailable</CardTitle><CardDescription>The recorded metric names could not be loaded.</CardDescription></CardHeader><CardContent><Button variant="outline" onClick={() => void metricCatalog.refetch()}>Retry metric list</Button></CardContent></Card>
      ) : trendPoints.length === 0 && (metricName || metricNames.length === 0) ? (
        <Card className="text-center">
          <CardHeader>
            <CardTitle className="text-lg">{metricName ? "No observations available for this metric" : "No observations available"}</CardTitle>
            <CardDescription>{metricName ? `No completed evaluation has recorded a value for ${metricName}.` : "This project has no recorded metric values yet. Completed evaluations with recorded scores add observations."}</CardDescription>
          </CardHeader>
          <CardContent className="pb-8"><Link className="inline-flex min-h-10 items-center border border-input bg-background px-4 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" to={`/projects/${projectId}/runs`}>Review evaluations</Link></CardContent>
        </Card>
      ) : !metricName ? (
        <Card className="rounded-none shadow-none">
          <CardHeader className="border-b border-border py-3">
            <CardTitle className="font-display text-xl">Metrics with recorded observations</CardTitle>
            <CardDescription>Choose one metric to inspect its own units, range and history. Values from different metrics are kept separate.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 sm:grid-cols-2 xl:grid-cols-3">
            {metrics.map((metric) => (
                <Link key={metric.name} to={`/projects/${encodeURIComponent(projectId ?? "")}/trends/${encodeURIComponent(metric.name)}`} className="group border border-border bg-background p-4 transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transform-none motion-reduce:transition-none">
                  <span className="block font-display text-lg font-semibold group-hover:text-primary">{metric.name}</span>
                  <span className="mt-2 block text-sm text-muted-foreground">{metric.unit ?? "Unit not declared"} · {metric.higher_is_better === null ? "Direction not declared" : metric.higher_is_better ? "Higher is better" : "Lower is better"}</span>
                </Link>
            ))}
          </CardContent>
        </Card>
      ) : onlyMissingValues ? (
        <Card className="text-center" role="status">
          <CardHeader>
            <CardTitle className="text-lg">No valid numeric observations</CardTitle>
            <CardDescription>{trendPoints.length} observation{trendPoints.length === 1 ? " was" : "s were"} returned, but none contained a finite numeric value. The source data needs review.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Tabs defaultValue="timeline" className="space-y-4">
          <TabsList aria-label="Trend views">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="drilldown">Drill-down</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid gap-4 md:grid-cols-3">
              <MetricCard label="Most Recent Value" value={formatTrendValue(summary.latest?.value)} />
              <MetricCard label="Minimum" value={formatTrendValue(summary.min)} />
              <MetricCard label="Maximum" value={formatTrendValue(summary.max)} />
            </div>
            {!summary.latest && (
              <p className="mt-3 text-sm text-muted-foreground">A latest value is unavailable because none of the valid observations has a readable timestamp.</p>
            )}
          </TabsContent>

          <TabsContent value="timeline">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Trend timeline</CardTitle>
                <CardDescription>{summary.validCount} valid numeric observations; missing values are excluded from the plot and retained in the table.</CardDescription>
              </CardHeader>
              <CardContent>
                {chartValueCount === 0 && <p className="mb-3 text-sm text-muted-foreground">No observations on this page have both a finite value and a readable timestamp. Inspect the observation table for source records.</p>}
                <div className="h-[320px] min-w-0 sm:h-[400px]" role="img" aria-label={`Time-positioned observation plot with ${chartValueCount} plotted values and ${summary.unavailableCount} unavailable values`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 8, right: 14, bottom: 12, left: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis type="number" dataKey="time_ms" domain={timeDomain} tickFormatter={(value: number) => new Date(value).toLocaleDateString()} minTickGap={26} />
                      <YAxis domain={trendChartDomain(summary.validValues)} allowDataOverflow width={72} label={{ value: selectedMetric?.unit ?? "Value (unit undeclared)", angle: -90, position: "insideLeft" }} />
                      <Tooltip formatter={(value: unknown, name: unknown) => name === "time_ms" ? [Number.isFinite(Number(value)) ? formatTrendTimestamp(new Date(Number(value)).toISOString()) : "Unavailable", "Recorded at"] : [formatTrendValue(value), "Recorded value"]} />
                      <Scatter name="Recorded observations" data={plottedPoints} dataKey="value" fill="#31593d" isAnimationActive={false} onClick={(point: unknown) => { const item = point as { id?: string; payload?: { id?: string } }; const id = item.id ?? item.payload?.id; if (id) setSelectedObservationId(id); }}>
                        {plottedPoints.map((point) => <Cell key={point.id} fill={selectedObservationId === point.id ? "#a1844b" : "#31593d"} stroke="#fff9ed" strokeWidth={selectedObservationId === point.id ? 3 : 1} />)}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{chartValueCount} plotted values on this page. Each point is one recorded observation; equal timestamps may have multiple points. {selectedMetric?.definition ?? "Metric metadata is unavailable."} Missing values and unreadable timestamps are listed below.</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="drilldown">
            <Card>
              <CardHeader><CardTitle className="text-lg">Observations</CardTitle></CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-sm">
                    <caption className="sr-only">Trend observations on the current page</caption>
                    <thead>
                      <tr className="border-b border-border text-left">
                        <th scope="col" className="p-2">Run ID</th>
                        <th scope="col" className="p-2">Value</th>
                        <th scope="col" className="p-2">Recorded at</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trendPoints.map((point, index) => (
                        <tr key={point.id || `${point.run_id}-${point.recorded_at}-${index}`} className={selectedObservationId === point.id ? "bg-primary/10" : index % 2 === 0 ? "bg-muted/50" : ""}>
                          <td className="p-2 font-mono">{point.run_id ? <Link className="underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring" to={`/projects/${projectId}/runs/${point.run_id}`}>{point.run_id.slice(0, 8)}…</Link> : "Unavailable"}</td>
                          <td className="p-2 tabular-nums">{formatTrendValue(point.value)}</td>
                          <td className="p-2">{formatTrendTimestamp(point.recorded_at)} <button type="button" className="ml-2 text-xs underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring" onClick={() => setSelectedObservationId(point.id)} aria-pressed={selectedObservationId === point.id}>Select</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-sm font-medium">{label}</CardTitle></CardHeader>
      <CardContent><p className="text-3xl font-bold tabular-nums">{value}</p></CardContent>
    </Card>
  );
}
