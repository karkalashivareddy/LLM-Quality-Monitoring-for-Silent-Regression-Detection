"use client";

import { useParams } from "react-router-dom";
import { useTrends } from "@/api/hooks";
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
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function TrendPage() {
  const { projectId, trendId } = useParams<{ projectId: string; trendId: string }>();
  const { data: trends, isLoading, isError, refetch } = useTrends(projectId ?? "", trendId);

  if (isLoading) {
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

  const trendPoints = trends?.items ?? [];
  const totalCount = trends?.total ?? trendPoints.length;
  const summary = summarizeTrend(trendPoints);
  const chartPoints = ascendingTrendPoints(trendPoints);
  const onlyMissingValues = trendPoints.length > 0 && summary.validCount === 0;
  const isPaged = totalCount > trendPoints.length;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Trend{trendId ? `: ${trendId}` : "s"}</h1>
        <p className="text-muted-foreground">
          {trendPoints.length === totalCount
            ? `${totalCount} observation${totalCount === 1 ? "" : "s"}`
            : `Showing ${trendPoints.length} of ${totalCount} observations`}
        </p>
      </header>

      {summary.unavailableCount > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-foreground" role="status">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <p>{summary.unavailableCount} observation{summary.unavailableCount === 1 ? " has" : "s have"} a missing or invalid numeric value and {summary.unavailableCount === 1 ? "is" : "are"} excluded from the summary and chart.</p>
        </div>
      )}

      {isPaged && (
        <p className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground" role="status">
          Summary and chart use the {trendPoints.length} observations on this page; {totalCount - trendPoints.length} additional observations are not included.
        </p>
      )}

      {trendPoints.length === 0 ? (
        <Card className="text-center">
          <CardHeader>
            <CardTitle className="text-lg">No observations available</CardTitle>
            <CardDescription>This project has no recorded values for this trend yet. Completed evaluations with recorded metric scores add observations.</CardDescription>
          </CardHeader>
        </Card>
      ) : onlyMissingValues ? (
        <Card className="text-center" role="status">
          <CardHeader>
            <CardTitle className="text-lg">No valid numeric observations</CardTitle>
            <CardDescription>{trendPoints.length} observation{trendPoints.length === 1 ? " was" : "s were"} returned, but none contained a finite numeric value. The source data needs review.</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Tabs defaultValue="overview" className="space-y-4">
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
                <CardDescription>{summary.validCount} valid numeric observations; unavailable values remain gaps.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[320px] min-w-0 sm:h-[400px]" role="img" aria-label={`Trend chart with ${summary.validCount} valid numeric observations and ${summary.unavailableCount} unavailable values`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartPoints} margin={{ top: 8, right: 12, bottom: 8, left: 4 }}>
                      <defs>
                        <linearGradient id="llmqTrendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="recorded_at" tickFormatter={formatTrendTimestamp} minTickGap={24} />
                      <YAxis domain={trendChartDomain(summary.validValues)} allowDataOverflow />
                      <Tooltip formatter={(value: unknown) => [formatTrendValue(value), "Value"]} labelFormatter={formatTrendTimestamp} />
                      <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fill="url(#llmqTrendFill)" connectNulls={false} isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Chart values are the observations returned for the selected metric. Missing or invalid values are shown as gaps.</p>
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
                        <tr key={point.id || `${point.run_id}-${point.recorded_at}-${index}`} className={index % 2 === 0 ? "bg-muted/50" : ""}>
                          <td className="p-2 font-mono">{point.run_id ? `${point.run_id.slice(0, 8)}…` : "Unavailable"}</td>
                          <td className="p-2 tabular-nums">{formatTrendValue(point.value)}</td>
                          <td className="p-2">{formatTrendTimestamp(point.recorded_at)}</td>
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
