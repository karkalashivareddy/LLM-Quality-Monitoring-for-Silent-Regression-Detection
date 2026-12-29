"use client";

import { Link, useParams } from "react-router-dom";
import { useState } from "react";
import { useAlerts, useComparisons, useDatasets, useModels, useProject, usePrompts, useRuns, useTrends } from "@/api/hooks";
import type { Alert, ComparisonReport, EvalRun, MetricComparison, TrendPoint } from "@/api/hooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatTrendTimestamp } from "@/lib/trend-data";
import { Activity, AlertTriangle, ArrowRight, Bell, ChartNoAxesCombined, CircleHelp, Database, FlaskConical, Loader2, ShieldCheck } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMetricChange, formatMetricInterval, formatMetricLevel, metricDisplaySpec } from "@/lib/metric-display";
import { StatisticalInterval } from "@/components/statistical-interval";

function compactRunDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

function StatusBadge({ value, prominent = false }: { value?: string; prominent?: boolean }) {
  const normalized = value?.toUpperCase() ?? "UNAVAILABLE";
  const regression = ["REGRESSION", "FAIL", "FAILED", "ERROR", "OPEN", "CRITICAL"].includes(normalized);
  const inconclusive = !regression && !["PASS", "IMPROVEMENT", "COMPLETED", "OK"].includes(normalized);
  const Icon = regression ? AlertTriangle : inconclusive ? CircleHelp : ShieldCheck;
  const className = regression ? "text-regression" : inconclusive ? "text-inconclusive" : "text-ok";
  const emphasis = prominent ? `border border-current/20 px-2 py-1 ${regression ? "bg-regression/10" : inconclusive ? "bg-inconclusive/10" : "bg-ok/10"} text-sm xl:text-xl` : "text-xs";
  return <span data-status={normalized} className={`inline-flex items-center gap-1.5 font-mono font-bold ${className} ${emphasis}`}><Icon className="size-4" aria-hidden="true" />{normalized}</span>;
}

function MetricStrip({ projectId, models, datasets, evaluations, alerts, metric, report }: { projectId: string; models?: number; datasets?: number; evaluations?: number; alerts?: number; metric?: MetricComparison; report?: ComparisonReport }) {
  const spec = metric ? metricDisplaySpec(metric) : undefined;
  const entries = [
    { label: "Models", value: models ?? "Unavailable", path: "models" },
    { label: "Datasets", value: datasets ?? "Unavailable", path: "datasets" },
    { label: "Evaluations", value: evaluations ?? "Unavailable", path: "runs" },
    { label: "Quality change", value: metric && spec ? formatMetricChange(metric.diff, spec) : "Unavailable", path: "comparisons" },
    { label: "Quality gate", value: <StatusBadge value={metric?.decision ?? report?.verdict} />, path: "comparisons" },
    { label: "Open alerts", value: alerts ?? "Unavailable", path: "alerts" },
  ];
  return <dl className="atlas-dashboard-metrics">{entries.map(({ label, value, path }) => <div key={label}><dt>{label}</dt><dd><Link to={`/projects/${projectId}/${path}`} aria-label={`${label}: ${typeof value === "string" || typeof value === "number" ? value : metric?.decision ?? report?.verdict ?? "Unavailable"}`}><span>{value}</span><ArrowRight className="size-3.5" aria-hidden="true" /></Link></dd></div>)}</dl>;
}

function HistoryPanel({ points, metricName }: { points: TrendPoint[]; metricName: string }) {
  const visible = points.filter((point) => point.metric_name === metricName).sort((a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at));
  const numeric = visible.filter((point) => typeof point.value === "number" && Number.isFinite(point.value));
  const spec = metricDisplaySpec({ name: metricName });
  const normalized = spec.percentage;
  const minValue = numeric.length ? Math.min(...numeric.map((point) => point.value!)) : 0;
  const maxValue = numeric.length ? Math.max(...numeric.map((point) => point.value!)) : 1;
  const domain: [number, number] | [string, string] = normalized
    ? [Math.max(0, minValue - 0.03), Math.min(1, maxValue + 0.03)]
    : ["dataMin - 3", "dataMax + 3"];
  const formatValue = (value: number | undefined) => value === undefined || !Number.isFinite(value)
    ? "Unavailable"
    : formatMetricLevel(value, spec);
  return (
    <Card className="min-w-0 rounded-none shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-border py-3"><CardTitle className="font-display text-2xl">Historical quality</CardTitle><p className="font-mono text-xs text-muted-foreground">{numeric.length} measured observations · {metricName}</p></CardHeader>
      <CardContent className="pt-3">
        {numeric.length < 2 ? <div className="grid min-h-36 place-items-center text-center text-sm text-muted-foreground"><div><ChartNoAxesCombined className="mx-auto mb-2 size-7" aria-hidden="true" /><p>No observations available</p><p className="mt-1 text-xs">A trend appears after completed evaluations record metric values.</p></div></div> : <>
      <div className="h-40 min-w-0" role="img" aria-label={`Historical quality chart for ${metricName} with ${numeric.length} measured observations`}>
            <ResponsiveContainer width="100%" height="100%"><LineChart data={visible} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="#a9ad99" strokeDasharray="3 4" vertical={false} />
              <XAxis dataKey="recorded_at" tickFormatter={formatTrendTimestamp} minTickGap={26} tick={{ fill: "#526158", fontSize: 11 }} />
              <YAxis tickFormatter={(value: number) => formatValue(value)} domain={domain} width={48} tick={{ fill: "#526158", fontSize: 11 }} />
              <Tooltip labelFormatter={(value) => formatTrendTimestamp(String(value))} formatter={(value: unknown) => [formatValue(typeof value === "number" ? value : undefined), normalized ? "Observed quality" : `Observed ${metricName}`]} />
              <Line type="linear" dataKey="value" name="Observed quality" stroke="#286345" strokeWidth={2} dot={{ r: 3, fill: "#286345" }} activeDot={{ r: 6, stroke: "#f6f1e6", strokeWidth: 2 }} connectNulls={false} isAnimationActive={false} />
            </LineChart></ResponsiveContainer>
          </div>
          <details className="mt-1 border-t border-border text-xs">
            <summary className="cursor-pointer px-2 py-2 font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">View historical data table</summary>
            <div className="overflow-x-auto"><table className="w-full min-w-[28rem] text-xs"><caption className="sr-only">Data table for historical quality chart</caption><thead><tr className="border-b border-border text-left"><th scope="col" className="px-2 py-1.5">Run ID</th><th scope="col" className="px-2 py-1.5">{normalized ? "Quality" : metricName}</th><th scope="col" className="px-2 py-1.5">Recorded</th></tr></thead><tbody>{numeric.slice(-4).reverse().map((point) => <tr key={`${point.run_id}-${point.recorded_at}`} className="border-b border-border"><td className="px-2 py-1.5 font-mono">{point.run_id?.slice(0, 8) ?? "Unavailable"}</td><td className="px-2 py-1.5 font-mono">{formatValue(point.value ?? undefined)}</td><td className="px-2 py-1.5">{formatTrendTimestamp(point.recorded_at)}</td></tr>)}</tbody></table></div>
          </details>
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
  const [selectedMetricName, setSelectedMetricName] = useState("");

  if ([projectQuery, runsQuery, comparisonsQuery, trendsQuery, alertsQuery].some((query) => query.isLoading)) {
    return <div className="grid min-h-72 place-items-center" role="status"><Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" /><span className="sr-only">Loading project overview</span></div>;
  }
  if (projectQuery.isError || !projectQuery.data) return <Card role="alert" className="mx-auto mt-12 max-w-xl rounded-none"><CardHeader><CardTitle>Project overview unavailable</CardTitle><p className="text-sm text-muted-foreground">The project could not be loaded. Check your access or try again.</p></CardHeader><CardContent><Button variant="outline" onClick={() => void projectQuery.refetch()}>Retry</Button></CardContent></Card>;

  const project = projectQuery.data;
  const recentRuns = runsQuery.data?.items ?? [];
  const recentComparisons = comparisonsQuery.data?.items ?? [];
  const report = recentComparisons[0];
  const metric = report?.metrics?.find((item) => item.name === selectedMetricName) ?? report?.metrics?.[0];
  const comparisonSpec = metric ? metricDisplaySpec(metric) : undefined;
  const points = trendsQuery.data?.items ?? [];
  const recentAlerts = alertsQuery.data?.items ?? [];
  const emptyWorkspace = [runsQuery, comparisonsQuery, datasetsQuery, promptsQuery, modelsQuery].every((query) => query.isSuccess)
    && recentRuns.length === 0 && recentComparisons.length === 0
    && (datasetsQuery.data?.total ?? 0) === 0 && (promptsQuery.data?.total ?? 0) === 0 && (modelsQuery.data?.total ?? 0) === 0;

  return <div className="mx-auto max-w-[100rem] space-y-2.5">
    <header className="atlas-dashboard-hero flex flex-wrap items-end justify-between gap-3 border-b border-border pb-2" onPointerMove={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--atlas-observatory-light", `${((event.clientX - bounds.left) / bounds.width) * 100}%`); }}>
      <span className="atlas-dashboard-hero__botanical" aria-hidden="true" /><span className="atlas-dashboard-hero__lens" aria-hidden="true" />
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Quality observatory</h1>
          {/synthetic|disposable/i.test(project.description) && <span className="border border-border px-2 py-1 font-mono text-xs font-bold text-muted-foreground">Synthetic review data</span>}
        </div>
        <p className="atlas-dashboard-hero__project">Project: {project.name}</p><p className="atlas-dashboard-hero__description">{project.description || "Track paired model quality, inspect uncertainty and apply quality gates."}</p>
        {recentRuns[0] && <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-muted-foreground"><span className="whitespace-nowrap">Latest run: {recentRuns[0]?.id.slice(0, 8) ?? "Unavailable"}</span><span className="hidden text-border sm:inline" aria-hidden="true">|</span>{report?.baseline_run_id && <span className="whitespace-nowrap">Compared to: {report.baseline_run_id.slice(0, 8)} (baseline)</span>}</p>}
      </div>
      <div className="atlas-dashboard-hero__actions flex flex-wrap items-center gap-2">
        {metric && report && <Link to={`/projects/${projectId}/comparisons/${report.id}`} className="inline-flex items-center gap-1 border border-border bg-surface px-2.5 py-2 text-xs font-semibold hover:bg-accent"><span className="font-mono">n={metric.sample_count ?? "—"}</span><span>Review paired evidence</span><ArrowRight className="size-3.5" aria-hidden="true" /></Link>}
        <Link to={"/projects/" + projectId + "/runs"}><Button size="sm"><FlaskConical className="size-4" aria-hidden="true" />New evaluation</Button></Link>
      </div>
    </header>
    {[runsQuery, comparisonsQuery, trendsQuery, alertsQuery].some((query) => query.isError) && <div className="flex flex-wrap items-center justify-between gap-3 border border-destructive/50 bg-destructive/5 p-3 text-sm" role="alert"><span>Some project data could not be loaded. Available sections remain visible.</span><Button variant="outline" size="sm" onClick={() => { void runsQuery.refetch(); void comparisonsQuery.refetch(); void trendsQuery.refetch(); void alertsQuery.refetch(); }}>Retry failed sections</Button></div>}
    {emptyWorkspace ? <section className="atlas-dashboard-onboarding" aria-labelledby="observatory-setup-title">
      <div className="atlas-dashboard-onboarding__intro"><p className="editorial-kicker text-primary">A new field station</p><h2 id="observatory-setup-title" className="font-display text-3xl font-semibold">Prepare the first quality observation</h2><p>There are no datasets, prompts, models or evaluations in this project yet. Build the inputs, evaluate the same cases twice, then inspect paired evidence and a configured gate.</p><Link to={`/projects/${projectId}/datasets`} className="inline-flex min-h-11 items-center gap-2 border border-primary bg-primary px-4 font-semibold text-primary-foreground">Prepare a dataset <ArrowRight className="size-4" aria-hidden="true" /></Link></div>
      <ol className="atlas-dashboard-onboarding__steps">
        {[["Dataset", "Prepare versioned cases", "datasets"], ["Prompt", "Version the instructions", "prompts"], ["Model", "Configure each model", "models"], ["Evaluation", "Run paired cases", "runs"], ["Comparison", "Inspect effect and uncertainty", "comparisons"], ["Quality gate", "Apply a tolerance policy", "gates"]].map(([label, description, path], index) => <li key={path}><Link to={`/projects/${projectId}/${path}`}><span>{String(index + 1).padStart(2, "0")}</span><strong>{label}</strong><small>{description}</small><ArrowRight className="size-4" aria-hidden="true" /></Link></li>)}
      </ol>
    </section> : <>
    <section aria-label="Latest comparison summary"><MetricStrip projectId={projectId} models={modelsQuery.data?.total} datasets={datasetsQuery.data?.total} evaluations={runsQuery.data?.total} alerts={alertsQuery.data?.total} metric={metric} report={report} /></section>
    <div className="atlas-dashboard-observations">
      <Card className="atlas-dashboard-report min-w-0 rounded-none shadow-none"><CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-2xl">Comparison report</CardTitle><p className="text-xs text-muted-foreground">{metric ? `${metric.name} · ${metric.sample_count ?? "Unknown"} verified paired observations` : "No paired comparison yet"}</p>{report && report.metrics.length > 1 && <div className="atlas-dashboard-metric-tabs" role="group" aria-label="Comparison metric">{report.metrics.map((item) => <button key={item.name} type="button" aria-pressed={metric?.name === item.name} onClick={() => setSelectedMetricName(item.name)}>{item.name}</button>)}</div>}</CardHeader><CardContent className="p-4">{metric && comparisonSpec && report ? <><StatisticalInterval label={`${metric.name} comparison`} estimate={metric.diff * comparisonSpec.scale} lower={metric.ci_lower * comparisonSpec.scale} upper={metric.ci_upper * comparisonSpec.scale} tolerance={metric.tolerance === undefined ? undefined : metric.tolerance * comparisonSpec.scale} unit={comparisonSpec.changeUnit} decision={metric.decision} /><p className="mt-4 text-sm">Candidate minus baseline: <strong>{formatMetricChange(metric.diff, comparisonSpec)}</strong> <span className="text-muted-foreground">{formatMetricInterval(metric.ci_lower, metric.ci_upper, comparisonSpec)} 95% interval</span></p><Link to={`/projects/${projectId}/comparisons/${report.id}`} className="mt-4 inline-flex min-h-10 items-center gap-2 border-b border-primary text-sm font-semibold text-primary">Inspect paired evidence <ArrowRight className="size-4" /></Link></> : <p className="py-8 text-sm text-muted-foreground">A paired report appears after the same cases are evaluated with baseline and candidate runs.</p>}</CardContent></Card>
      <Card className="atlas-dashboard-gate min-w-0 rounded-none shadow-none"><CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-2xl">Quality gate</CardTitle><p className="text-xs text-muted-foreground">Decision from the latest comparison</p></CardHeader><CardContent className="p-4"><div className="atlas-dashboard-gate__result"><StatusBadge prominent value={metric?.decision ?? report?.verdict} /><p>{metric?.details || (report ? "Inspect the paired estimate, confidence interval and configured tolerance before release." : "No comparison decision is available yet.")}</p></div>{report && <Link to={`/projects/${projectId}/comparisons/${report.id}`} className="mt-3 inline-flex min-h-10 items-center gap-1 border-b border-primary text-sm font-semibold text-primary">View decision evidence <ArrowRight className="size-4" /></Link>}</CardContent></Card>
      <Card className="atlas-dashboard-run min-w-0 rounded-none shadow-none"><CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-2xl">Evaluation status</CardTitle></CardHeader><CardContent className="p-4">{recentRuns[0] ? <><StatusBadge value={recentRuns[0].status} /><dl><div><dt>Run ID</dt><dd>{recentRuns[0].id.slice(0, 12)}</dd></div><div><dt>Completed items</dt><dd>{recentRuns[0].completed_items}/{recentRuns[0].total_items}</dd></div><div><dt>Created</dt><dd>{compactRunDate(recentRuns[0].created_at)}</dd></div></dl><Link to={`/projects/${projectId}/runs/${recentRuns[0].id}`} className="mt-3 inline-flex min-h-10 items-center gap-1 border-b border-primary text-sm font-semibold text-primary">View run <ArrowRight className="size-4" /></Link></> : <p className="text-sm text-muted-foreground">No evaluation has been run yet.</p>}</CardContent></Card>
    </div>
    <div className="atlas-dashboard-history"><HistoryPanel points={points} metricName={metric?.name ?? "exact_match"} /><RecentRuns runs={recentRuns} projectId={projectId} /></div>
    <div className="atlas-dashboard-activity">
      <RecentAlerts alerts={recentAlerts} projectId={projectId} />
      <Card><CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-xl">Dataset &amp; prompt activity</CardTitle></CardHeader><CardContent className="space-y-0 px-2 pt-1"><Inventory label="Datasets" value={datasetsQuery.data?.total} icon={Database} href={"/projects/" + projectId + "/datasets"} /><Inventory label="Prompt versions" value={promptsQuery.data?.total} icon={Activity} href={"/projects/" + projectId + "/prompts"} /><Inventory label="Model configurations" value={modelsQuery.data?.total} icon={ShieldCheck} href={"/projects/" + projectId + "/models"} /></CardContent></Card>
    </div>
    </>}
  </div>;
}

function Inventory({ label, value, icon: Icon, href }: { label: string; value?: number; icon: typeof Database; href: string }) {
  return <Link to={href} className="flex items-center gap-2 border-b border-border px-2 py-2 last:border-b-0 hover:bg-accent"><Icon className="size-4 shrink-0 text-primary" aria-hidden="true" /><span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{label}</span><span className="font-mono text-sm font-semibold">{value ?? "—"}</span><ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>;
}
