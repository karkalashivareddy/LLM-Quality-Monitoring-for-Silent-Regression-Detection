"use client";

import { Link, useParams } from "react-router-dom";
import { useAlerts, useComparisons, useDatasets, useModels, useProject, usePrompts, useRuns, useTrends } from "@/api/hooks";
import type { Alert, ComparisonReport, EvalRun, MetricComparison, TrendPoint } from "@/api/hooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatTrendTimestamp } from "@/lib/trend-data";
import { Activity, AlertTriangle, ArrowRight, Bell, ChartNoAxesCombined, CircleHelp, Database, FlaskConical, Loader2, ShieldCheck } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

function asPercent(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return "Unavailable";
  return `${(Math.abs(value) <= 1 ? value * 100 : value).toFixed(0)}%`;
}

function asPoints(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return "Unavailable";
  const points = Math.abs(value) <= 1 ? value * 100 : value;
  return `${points > 0 ? "+" : ""}${points.toFixed(1)} pp`;
}

function StatusBadge({ value }: { value?: string }) {
  const normalized = value?.toUpperCase() ?? "UNAVAILABLE";
  const regression = normalized === "REGRESSION" || normalized === "FAILED";
  const inconclusive = normalized === "INCONCLUSIVE" || normalized === "REVIEW";
  const Icon = regression ? AlertTriangle : inconclusive ? CircleHelp : ShieldCheck;
  const className = regression ? "text-regression" : inconclusive ? "text-inconclusive" : "text-ok";
  return <span className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold ${className}`}><Icon className="size-4" aria-hidden="true" />{normalized}</span>;
}

function MetricStrip({ metric, report, latestRun }: { metric?: MetricComparison; report?: ComparisonReport; latestRun?: EvalRun }) {
  const entries = [
    ["Latest run", latestRun?.id.slice(0, 8) ?? "Unavailable"],
    ["Quality", asPercent(metric?.candidate_value)],
    ["Delta", asPoints(metric?.diff)],
    ["Gate", <StatusBadge key="status" value={metric?.decision ?? report?.verdict} />],
  ] as const;
  return <dl className="grid overflow-hidden border-y border-border bg-surface sm:grid-cols-2 xl:grid-cols-4">{entries.map(([label, value]) => <div key={label} className="min-w-0 border-b border-r border-border px-3 py-2.5 last:border-r-0 sm:px-4 xl:border-b-0"><dt className="editorial-kicker text-muted-foreground">{label}</dt><dd className={`mt-0.5 break-words font-display text-xl font-bold ${label === "Delta" && metric?.decision === "REGRESSION" ? "text-regression" : label === "Delta" && metric?.decision === "IMPROVEMENT" ? "text-ok" : ""}`}>{value}</dd></div>)}</dl>;
}

function MetricRadar({ metrics }: { metrics: MetricComparison[] }) {
  const usable = metrics.filter((metric) => Number.isFinite(metric.diff));
  if (usable.length === 0) return <div className="grid min-h-48 place-items-center text-center text-sm text-muted-foreground"><div><ChartNoAxesCombined className="mx-auto mb-2 size-7" aria-hidden="true" /><p>No paired metric observations</p><p className="mt-1 text-xs">The instrument appears after a comparison is recorded.</p></div></div>;
  const points = usable.map((metric, index) => {
    const angle = (index / usable.length) * Math.PI * 2 - Math.PI / 2;
    const raw = Math.min(1, Math.abs(metric.diff) / Math.max(0.01, Math.abs(metric.tolerance ?? 0.1) * 2));
    const radius = 18 + raw * 78;
    return { metric, x: 110 + Math.cos(angle) * radius, y: 110 + Math.sin(angle) * radius };
  });
  const description = points.map(({ metric }) => `${metric.name}: ${asPoints(metric.diff)}`).join("; ");
  return <div className="grid grid-cols-[minmax(0,1fr)_minmax(7rem,.7fr)] items-center gap-2">
    <svg className="mx-auto block w-full max-w-[16rem]" viewBox="0 0 220 220" role="img" aria-label={`Paired metric shift radar. ${description}`}>
      <circle cx="110" cy="110" r="96" fill="none" stroke="#526158" strokeWidth="1.2" />
      {[24, 48, 72, 96].map((radius) => <circle key={radius} cx="110" cy="110" r={radius} fill="none" stroke="#879184" strokeDasharray="3 4" strokeWidth=".8" />)}
      {points.map(({ metric, x, y }) => <g key={metric.name}><line x1="110" y1="110" x2={x} y2={y} stroke="#a9ad99" strokeWidth=".7" /><circle cx={x} cy={y} r="3.5" fill={metric.decision === "REGRESSION" ? "#bd3325" : "#286345"} /></g>)}
      <circle cx="110" cy="110" r="4" fill="#193d2d" />
    </svg>
    <ul className="space-y-2 text-xs">{points.slice(0, 5).map(({ metric }) => <li key={metric.name} className="flex items-start gap-2"><span className={`mt-1 size-2 shrink-0 rounded-full ${metric.decision === "REGRESSION" ? "bg-regression" : "bg-primary"}`} aria-hidden="true" /><span><span className="block font-medium">{metric.name}</span><span className="font-mono text-muted-foreground">{asPoints(metric.diff)}</span></span></li>)}</ul>
  </div>;
}

function HistoryPanel({ points }: { points: TrendPoint[] }) {
  const visible = [...points].sort((a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at));
  const numeric = visible.filter((point) => typeof point.value === "number" && Number.isFinite(point.value));
  return (
    <Card className="min-w-0 rounded-none shadow-none">
      <CardHeader className="border-b border-border py-3"><CardTitle className="font-display text-2xl">Historical quality</CardTitle></CardHeader>
      <CardContent className="pt-4">
        {numeric.length < 2 ? <div className="grid min-h-56 place-items-center text-center text-sm text-muted-foreground"><div><ChartNoAxesCombined className="mx-auto mb-2 size-8" aria-hidden="true" /><p>No observations available</p><p className="mt-1 text-xs">A trend appears after completed evaluations record metric values.</p></div></div> : <>
      <div className="h-48 min-w-0" role="img" aria-label={`Historical quality chart with ${numeric.length} measured observations`}>
            <ResponsiveContainer width="100%" height="100%"><LineChart data={visible} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="#a9ad99" strokeDasharray="3 4" vertical={false} />
              <XAxis dataKey="recorded_at" tickFormatter={formatTrendTimestamp} minTickGap={26} tick={{ fill: "#526158", fontSize: 11 }} />
              <YAxis tickFormatter={(value: number) => asPercent(value)} domain={["dataMin - 0.03", "dataMax + 0.03"]} width={48} tick={{ fill: "#526158", fontSize: 11 }} />
              <Tooltip labelFormatter={(value) => formatTrendTimestamp(String(value))} formatter={(value: unknown) => [asPercent(typeof value === "number" ? value : undefined), "Observed quality"]} />
              <Line type="linear" dataKey="value" name="Observed quality" stroke="#286345" strokeWidth={2} dot={{ r: 3, fill: "#286345" }} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
            </LineChart></ResponsiveContainer>
          </div>
          <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[30rem] text-xs"><caption className="sr-only">Data table for historical quality chart</caption><thead><tr className="border-b border-border text-left"><th scope="col" className="p-2">Run ID</th><th scope="col" className="p-2">Quality</th><th scope="col" className="p-2">Recorded</th></tr></thead><tbody>{numeric.slice(-5).reverse().map((point) => <tr key={`${point.run_id}-${point.recorded_at}`} className="border-b border-border"><td className="p-2 font-mono">{point.run_id?.slice(0, 8) ?? "Unavailable"}</td><td className="p-2 font-mono">{asPercent(point.value ?? undefined)}</td><td className="p-2">{formatTrendTimestamp(point.recorded_at)}</td></tr>)}</tbody></table></div>
        </>}
      </CardContent>
    </Card>
  );
}

function RecentRuns({ runs, projectId }: { runs: EvalRun[]; projectId: string }) {
  return <Card className="min-w-0 rounded-none shadow-none"><CardHeader className="flex-col items-start gap-2 border-b border-border py-3 sm:flex-row sm:items-center sm:justify-between"><CardTitle className="font-display text-xl sm:text-2xl">Recent evaluations</CardTitle><Link to={`/projects/${projectId}/runs`} className="inline-flex items-center gap-1 text-sm text-primary">All runs <ArrowRight className="size-4" /></Link></CardHeader><CardContent className="overflow-x-auto pt-2"><table className="w-full min-w-[34rem] text-sm"><caption className="sr-only">Recent evaluation runs for this project</caption><thead><tr className="border-b border-border text-left font-mono text-xs uppercase"><th scope="col" className="p-2">Run ID</th><th scope="col" className="p-2">Status</th><th scope="col" className="p-2">Items</th><th scope="col" className="p-2">Created</th></tr></thead><tbody>{runs.slice(0, 5).map((run) => <tr key={run.id} className="border-b border-border"><td className="p-2 font-mono"><Link to={`/projects/${projectId}/runs/${run.id}`} className="underline decoration-border underline-offset-2">{run.id.slice(0, 8)}</Link></td><td className="p-2"><StatusBadge value={run.status} /></td><td className="p-2 font-mono">{run.completed_items}/{run.total_items}</td><td className="p-2 text-muted-foreground">{formatTrendTimestamp(run.created_at)}</td></tr>)}</tbody></table>{runs.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No evaluation runs yet.</p>}</CardContent></Card>;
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

  return <div className="mx-auto max-w-[100rem] space-y-3">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-2"><div><div className="flex flex-wrap items-center gap-3"><h1 className="font-display text-3xl font-bold tracking-tight">Quality overview</h1><span className="border border-regression/50 px-2 py-1 font-mono text-xs font-bold text-regression">Illustrative data</span></div><p className="mt-1 font-mono text-xs text-muted-foreground">Project: {project.name} <span className="px-1.5">|</span> Latest run: {recentRuns[0]?.id.slice(0, 8) ?? "Unavailable"} <span className="px-1.5">|</span> Compared to: {report?.baseline_run_id?.slice(0, 8) ?? "Unavailable"} (baseline)</p></div><div className="flex flex-wrap items-center gap-2"><span className="hidden border border-border px-2 py-1.5 font-mono text-[0.68rem] font-bold text-muted-foreground sm:inline">Observed project data</span><Link to={`/projects/${projectId}/runs`}><Button size="sm"><FlaskConical className="mr-2 size-4" aria-hidden="true" />New evaluation</Button></Link></div></header>
    {[runsQuery, comparisonsQuery, trendsQuery, alertsQuery].some((query) => query.isError) && <div className="flex flex-wrap items-center justify-between gap-3 border border-destructive/50 bg-destructive/5 p-3 text-sm" role="alert"><span>Some project data could not be loaded. Available sections remain visible.</span><Button variant="outline" size="sm" onClick={() => { void runsQuery.refetch(); void comparisonsQuery.refetch(); void trendsQuery.refetch(); void alertsQuery.refetch(); }}>Retry failed sections</Button></div>}
    <section aria-label="Latest comparison summary"><MetricStrip metric={metric} report={report} latestRun={recentRuns[0]} /></section>
    <div className="grid gap-3 xl:grid-cols-[1.2fr_0.8fr]"><HistoryPanel points={points} /><Card className="min-w-0 rounded-none shadow-none"><CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-xl">Anomaly radar <span className="font-mono text-xs font-normal text-muted-foreground">(Δ quality)</span></CardTitle></CardHeader><CardContent className="space-y-3 pt-2"><MetricRadar metrics={report?.metrics ?? []} />{metric ? <><div className="grid grid-cols-2 gap-2 border-t border-border pt-2 text-xs"><div><span className="text-muted-foreground">Paired cases</span><span className="mono-data ml-2 font-semibold">{metric.sample_count ?? "Unavailable"}</span></div><div><span className="text-muted-foreground">Adjusted p</span><span className="mono-data ml-2 font-semibold">{metric.adjusted_p_value?.toPrecision(3) ?? "Unavailable"}</span></div></div><Link to={`/projects/${projectId}/comparisons/${report?.id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-primary">Review paired evidence <ArrowRight className="size-4" /></Link></> : <p className="border-t border-border pt-2 text-xs text-muted-foreground">No comparison evidence recorded.</p>}</CardContent></Card></div>
    <div className="grid gap-3 xl:grid-cols-[1.2fr_0.9fr_0.9fr]"><RecentRuns runs={recentRuns} projectId={projectId} /><RecentAlerts alerts={recentAlerts} projectId={projectId} /><Card className="rounded-none shadow-none"><CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-xl">Dataset &amp; prompt activity</CardTitle></CardHeader><CardContent className="space-y-0 pt-1"><Inventory label="Datasets" value={datasetsQuery.data?.total} icon={Database} href={`/projects/${projectId}/datasets`} /><Inventory label="Prompt versions" value={promptsQuery.data?.total} icon={Activity} href={`/projects/${projectId}/prompts`} /><Inventory label="Model configurations" value={modelsQuery.data?.total} icon={ShieldCheck} href={`/projects/${projectId}/models`} /></CardContent></Card></div>
  </div>;
}

function Inventory({ label, value, icon: Icon, href }: { label: string; value?: number; icon: typeof Database; href: string }) {
  return <Link to={href} className="flex items-center gap-3 p-3 hover:bg-accent"><Icon className="size-5 text-primary" aria-hidden="true" /><span className="flex-1"><span className="block text-sm text-muted-foreground">{label}</span><span className="font-display text-2xl font-bold">{value ?? "—"}</span></span><ArrowRight className="size-4" aria-hidden="true" /></Link>;
}
