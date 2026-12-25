"use client";

import { Link, useParams } from "react-router-dom";
import { useAlerts, useComparisons, useDatasets, useModels, useProject, usePrompts, useRuns, useTrends } from "@/api/hooks";
import type { Alert, ComparisonReport, EvalRun, MetricComparison, TrendPoint } from "@/api/hooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatTrendTimestamp } from "@/lib/trend-data";
import { Activity, AlertTriangle, ArrowRight, Bell, ChartNoAxesCombined, CircleHelp, Database, FlaskConical, Loader2, ShieldCheck } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RadarAtlasFigure } from "@/components/radar-atlas-figure";

function asPercent(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return "Unavailable";
  return `${(Math.abs(value) <= 1 ? value * 100 : value).toFixed(0)}%`;
}

function asPoints(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return "Unavailable";
  const points = Math.abs(value) <= 1 ? value * 100 : value;
  return `${points > 0 ? "+" : ""}${points.toFixed(1)} pp`;
}

function asInterval(lower: number | undefined, upper: number | undefined): string {
  if (lower === undefined || upper === undefined || !Number.isFinite(lower) || !Number.isFinite(upper)) return "Unavailable";
  const toPoints = (value: number) => (Math.abs(value) <= 1 ? value * 100 : value).toFixed(0);
  return `[${toPoints(lower)}, ${toPoints(upper)}] pp`;
}

function compactRunDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function StatusBadge({ value }: { value?: string }) {
  const normalized = value?.toUpperCase() ?? "UNAVAILABLE";
  const regression = normalized === "REGRESSION" || normalized === "FAILED";
  const inconclusive = normalized === "INCONCLUSIVE" || normalized === "REVIEW";
  const Icon = regression ? AlertTriangle : inconclusive ? CircleHelp : ShieldCheck;
  const className = regression ? "text-regression" : inconclusive ? "text-inconclusive" : "text-ok";
  return <span className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold ${className}`}><Icon className="size-4" aria-hidden="true" />{normalized}</span>;
}

function MetricStrip({ metric, report }: { metric?: MetricComparison; report?: ComparisonReport }) {
  const entries = [
    ["Baseline", asPercent(metric?.baseline_value)],
    ["Candidate", asPercent(metric?.candidate_value)],
    ["Delta", asPoints(metric?.diff)],
    ["95% CI", asInterval(metric?.ci_lower, metric?.ci_upper)],
    ["Gate", <StatusBadge key="status" value={metric?.decision ?? report?.verdict} />],
  ] as const;
  return <dl className="grid overflow-hidden border-y border-border bg-surface sm:grid-cols-2 xl:grid-cols-5">{entries.map(([label, value]) => <div key={label} className="min-w-0 border-b border-r border-border px-3 py-2 last:border-r-0 sm:px-3 xl:border-b-0"><dt className="editorial-kicker text-muted-foreground">{label}</dt><dd className={`mt-0.5 break-words font-display text-lg font-bold ${label === "Delta" && metric?.decision === "REGRESSION" ? "text-regression" : label === "Delta" && metric?.decision === "IMPROVEMENT" ? "text-ok" : ""}`}>{value}</dd></div>)}</dl>;
}

function InstrumentPanel() {
  return <Card className="min-w-0 overflow-hidden">
    <CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-xl">Radar instrument <span className="font-mono text-xs font-normal text-muted-foreground">/ conceptual</span></CardTitle></CardHeader>
    <CardContent className="px-2 pt-2 sm:px-3">
      <RadarAtlasFigure figureNumber="01" caption="Conceptual signal" conceptualOnly />
      <p className="sr-only">The instrument illustration is conceptual and does not encode this project’s observations.</p>
    </CardContent>
  </Card>;
}
function HistoryPanel({ points }: { points: TrendPoint[] }) {
  const visible = [...points].sort((a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at));
  const numeric = visible.filter((point) => typeof point.value === "number" && Number.isFinite(point.value));
  return (
    <Card className="min-w-0 rounded-none shadow-none">
      <CardHeader className="border-b border-border py-3"><CardTitle className="font-display text-2xl">Historical quality</CardTitle></CardHeader>
      <CardContent className="pt-3">
        {numeric.length < 2 ? <div className="grid min-h-48 place-items-center text-center text-sm text-muted-foreground"><div><ChartNoAxesCombined className="mx-auto mb-2 size-8" aria-hidden="true" /><p>No observations available</p><p className="mt-1 text-xs">A trend appears after completed evaluations record metric values.</p></div></div> : <>
      <div className="h-44 min-w-0" role="img" aria-label={`Historical quality chart with ${numeric.length} measured observations`}>
            <ResponsiveContainer width="100%" height="100%"><LineChart data={visible} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="#a9ad99" strokeDasharray="3 4" vertical={false} />
              <XAxis dataKey="recorded_at" tickFormatter={formatTrendTimestamp} minTickGap={26} tick={{ fill: "#526158", fontSize: 11 }} />
              <YAxis tickFormatter={(value: number) => asPercent(value)} domain={["dataMin - 0.03", "dataMax + 0.03"]} width={48} tick={{ fill: "#526158", fontSize: 11 }} />
              <Tooltip labelFormatter={(value) => formatTrendTimestamp(String(value))} formatter={(value: unknown) => [asPercent(typeof value === "number" ? value : undefined), "Observed quality"]} />
              <Line type="linear" dataKey="value" name="Observed quality" stroke="#286345" strokeWidth={2} dot={{ r: 3, fill: "#286345" }} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
            </LineChart></ResponsiveContainer>
          </div>
          <div className="mt-1 overflow-x-auto"><table className="w-full min-w-[28rem] text-xs"><caption className="sr-only">Data table for historical quality chart</caption><thead><tr className="border-b border-border text-left"><th scope="col" className="px-2 py-1.5">Run ID</th><th scope="col" className="px-2 py-1.5">Quality</th><th scope="col" className="px-2 py-1.5">Recorded</th></tr></thead><tbody>{numeric.slice(-4).reverse().map((point) => <tr key={`${point.run_id}-${point.recorded_at}`} className="border-b border-border"><td className="px-2 py-1.5 font-mono">{point.run_id?.slice(0, 8) ?? "Unavailable"}</td><td className="px-2 py-1.5 font-mono">{asPercent(point.value ?? undefined)}</td><td className="px-2 py-1.5">{formatTrendTimestamp(point.recorded_at)}</td></tr>)}</tbody></table></div>
        </>}
      </CardContent>
    </Card>
  );
}

function RecentRuns({ runs, projectId }: { runs: EvalRun[]; projectId: string }) {
  return <Card className="min-w-0 rounded-none shadow-none"><CardHeader className="flex-col items-start gap-2 border-b border-border py-3 sm:flex-row sm:items-center sm:justify-between"><CardTitle className="font-display text-xl sm:text-2xl">Recent evaluations</CardTitle><Link to={`/projects/${projectId}/runs`} className="inline-flex items-center gap-1 text-sm text-primary">All runs <ArrowRight className="size-4" /></Link></CardHeader><CardContent className="min-w-0 overflow-hidden pt-2"><table className="w-full table-fixed text-[11px] leading-tight sm:text-xs"><caption className="sr-only">Recent evaluation runs for this project</caption><colgroup><col className="w-[22%]" /><col className="w-[35%]" /><col className="w-[17%]" /><col className="w-[26%]" /></colgroup><thead><tr className="border-b border-border text-left font-mono text-[10px] uppercase"><th scope="col" className="truncate px-1.5 py-2">Run ID</th><th scope="col" className="truncate px-1.5 py-2">Status</th><th scope="col" className="truncate px-1.5 py-2">Items</th><th scope="col" className="truncate px-1.5 py-2">Created</th></tr></thead><tbody>{runs.slice(0, 5).map((run) => <tr key={run.id} className="border-b border-border"><td className="truncate px-1.5 py-2 font-mono"><Link title={run.id} to={`/projects/${projectId}/runs/${run.id}`} className="underline decoration-border underline-offset-2">{run.id.slice(0, 8)}</Link></td><td className="truncate px-1.5 py-2"><StatusBadge value={run.status} /></td><td className="truncate px-1.5 py-2 font-mono">{run.completed_items}/{run.total_items}</td><td className="truncate px-1.5 py-2 text-muted-foreground" title={formatTrendTimestamp(run.created_at)}>{compactRunDate(run.created_at)}</td></tr>)}</tbody></table>{runs.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No evaluation runs yet.</p>}</CardContent></Card>;
}

function RecentAlerts({ alerts, projectId }: { alerts: Alert[]; projectId: string }) {
  return <Card className="min-w-0 rounded-none shadow-none"><CardHeader className="flex-row items-center justify-between border-b border-border py-3"><CardTitle className="flex items-center gap-2 font-display text-2xl"><Bell className="size-5" aria-hidden="true" />Recent alerts</CardTitle><Link to={`/projects/${projectId}/alerts`} className="inline-flex items-center gap-1 text-sm text-primary">All alerts <ArrowRight className="size-4" /></Link></CardHeader><CardContent className="space-y-1 pt-2">{alerts.slice(0, 4).map((alert) => <Link key={alert.id} to={`/projects/${projectId}/alerts/${alert.id}`} className="flex items-start gap-3 border-b border-border px-2 py-3 hover:bg-accent"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-regression" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block font-semibold">{alert.message}</span><span className="mt-1 block text-xs text-muted-foreground">{formatTrendTimestamp(alert.created_at)}</span></span><StatusBadge value={alert.acknowledged ? "ACKNOWLEDGED" : "OPEN"} /></Link>)}{alerts.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No recent alerts.</p>}</CardContent></Card>;
}

export function ProjectPage() {
  const { projectId = "" } = useParams<{ projectId: string }>();
  const projectQuery = useProject(projectId);
  const runsQuery = useRuns(projectId);
  const comparisonsQuery = useComparisons(projectId);
  const trendsQuery = useTrends(projectId);
  const alertsQuery = useAlerts(projectId, false);
  const datasetsQuery = useDatasets(projectId);
  const promptsQuery = usePrompts(projectId);
  const modelsQuery = useModels(projectId);

  if ([projectQuery, runsQuery, comparisonsQuery, trendsQuery, alertsQuery].some((query) => query.isLoading)) {
    return <div className="grid min-h-72 place-items-center" role="status"><Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" /><span className="sr-only">Loading project overview</span></div>;
  }
  if (projectQuery.isError || !projectQuery.data) return <Card role="alert" className="mx-auto mt-12 max-w-xl rounded-none"><CardHeader><CardTitle>Project overview unavailable</CardTitle><p className="text-sm text-muted-foreground">The project could not be loaded. Check your access or try again.</p></CardHeader><CardContent><Button variant="outline" onClick={() => void projectQuery.refetch()}>Retry</Button></CardContent></Card>;

  const project = projectQuery.data;
  const recentRuns = runsQuery.data?.items ?? [];
  const recentComparisons = comparisonsQuery.data?.items ?? [];
  const report = recentComparisons[0];
  const metric = report?.metrics?.[0];
  const points = trendsQuery.data?.items ?? [];
  const recentAlerts = alertsQuery.data?.items ?? [];

  return <div className="mx-auto max-w-[100rem] space-y-2.5">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-2">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Project overview</h1>
          <span className="border border-regression/50 px-2 py-1 font-mono text-xs font-bold text-regression">Illustrative data</span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted-foreground"><span>Project: {project.name}</span><span className="hidden text-border sm:inline" aria-hidden="true">|</span><span className="whitespace-nowrap">Latest run: {recentRuns[0]?.id.slice(0, 8) ?? "Unavailable"}</span><span className="hidden text-border sm:inline" aria-hidden="true">|</span><span className="whitespace-nowrap">Compared to: {report?.baseline_run_id?.slice(0, 8) ?? "Unavailable"} (baseline)</span></p>
      </div>
      <Link to={"/projects/" + projectId + "/runs"}><Button size="sm"><FlaskConical className="size-4" aria-hidden="true" />New evaluation</Button></Link>
    </header>
    {[runsQuery, comparisonsQuery, trendsQuery, alertsQuery].some((query) => query.isError) && <div className="flex flex-wrap items-center justify-between gap-3 border border-destructive/50 bg-destructive/5 p-3 text-sm" role="alert"><span>Some project data could not be loaded. Available sections remain visible.</span><Button variant="outline" size="sm" onClick={() => { void runsQuery.refetch(); void comparisonsQuery.refetch(); void trendsQuery.refetch(); void alertsQuery.refetch(); }}>Retry failed sections</Button></div>}
    <section aria-label="Latest comparison summary"><MetricStrip metric={metric} report={report} /></section>
    <div className="grid items-stretch gap-2.5 xl:grid-cols-[1.02fr_0.98fr]"><HistoryPanel points={points} /><InstrumentPanel /></div>
    {metric && <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-y border-border bg-surface px-3 py-2 text-xs"><span><strong className="font-semibold">Paired evidence:</strong> {metric.name}, {asPoints(metric.diff)}, 95% CI {asInterval(metric.ci_lower, metric.ci_upper)}, n={metric.sample_count ?? "Unavailable"}, adjusted p={metric.adjusted_p_value?.toPrecision(3) ?? "Unavailable"}</span><Link to={"/projects/" + projectId + "/comparisons/" + report?.id} className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary">Review comparison <ArrowRight className="size-4" /></Link></p>}
    <div className="grid gap-2.5 xl:grid-cols-[1.2fr_1fr_1fr]">
      <RecentRuns runs={recentRuns} projectId={projectId} />
      <RecentAlerts alerts={recentAlerts} projectId={projectId} />
      <Card><CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-xl">Dataset &amp; prompt activity</CardTitle></CardHeader><CardContent className="space-y-0 px-2 pt-1"><Inventory label="Datasets" value={datasetsQuery.data?.total} icon={Database} href={"/projects/" + projectId + "/datasets"} /><Inventory label="Prompt versions" value={promptsQuery.data?.total} icon={Activity} href={"/projects/" + projectId + "/prompts"} /><Inventory label="Model configurations" value={modelsQuery.data?.total} icon={ShieldCheck} href={"/projects/" + projectId + "/models"} /></CardContent></Card>
    </div>
  </div>;
}

function Inventory({ label, value, icon: Icon, href }: { label: string; value?: number; icon: typeof Database; href: string }) {
  return <Link to={href} className="flex items-center gap-3 p-3 hover:bg-accent"><Icon className="size-5 text-primary" aria-hidden="true" /><span className="flex-1"><span className="block text-sm text-muted-foreground">{label}</span><span className="font-display text-2xl font-bold">{value ?? "—"}</span></span><ArrowRight className="size-4" aria-hidden="true" /></Link>;
}
