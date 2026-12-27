"use client";

import { Link, useNavigate, useParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { useComparison, useComparisons, useCreateComparison, useGates, useRunItems, useRuns } from "@/api/hooks";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, ZAxis, ReferenceLine, XAxis, YAxis } from "recharts";
import { ArrowUpRight, ChevronLeft, ChevronRight, GitCompareArrows, Loader2 } from "lucide-react";
import { StatisticalInterval } from "@/components/statistical-interval";
import { AtlasIllustration } from "@/components/atlas-illustration";
import { useReducedMotion } from "framer-motion";
import { formatMetricChange, formatMetricInterval, formatMetricLevel, formatMetricTolerance, metricChangeOutcome, metricDisplaySpec } from "@/lib/metric-display";

export function ComparisonsListPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const { data, isLoading, isError, refetch } = useComparisons(projectId!, page, 20);
  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Comparisons</h1>
          <p className="text-sm text-muted-foreground">Paired baseline and candidate reports for this project.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>Create comparison</Button>
      </div>
      <Card className="rounded-none shadow-none">
        <CardHeader className="flex flex-row items-end justify-between gap-3 border-b border-border py-3"><div><p className="editorial-kicker text-muted-foreground">Evidence archive</p><CardTitle className="mt-1 font-display text-xl">Reports ({data?.total || 0})</CardTitle></div><span className="hidden font-mono text-xs text-muted-foreground sm:block">Baseline / candidate / decision</span></CardHeader>
        <CardContent className="space-y-2 pt-3">
          {isError ? <div className="flex items-center justify-between gap-3 py-4 text-sm" role="alert"><span>Comparison reports could not be loaded.</span><Button variant="outline" size="sm" onClick={() => void refetch()}>Retry</Button></div> : null}
          {!isError && (!data?.items?.length) ? (
            <div className="border border-dashed border-border bg-surface px-4 py-5">
              <AtlasIllustration scene="paired-signal" compact className="mb-4 w-full max-w-[28rem]" />
              <p className="font-display text-xl font-semibold">No paired comparison yet</p>
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">A report appears after baseline and candidate runs use the same dataset version. These steps show where to prepare and inspect that evidence.</p>
              <ol className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <li className="border-t border-border pt-3"><p className="editorial-kicker text-muted-foreground">01 / Dataset</p><p className="mt-1 font-display text-lg font-semibold">Create paired evaluation items</p><p className="mt-1 text-sm text-muted-foreground">Give each case a stable item ID so both runs can be matched.</p><Link className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline" to={`/projects/${projectId}/datasets`}>Prepare a dataset <ChevronRight className="size-4" aria-hidden="true" /></Link></li>
                <li className="border-t border-border pt-3"><p className="editorial-kicker text-muted-foreground">02 / Evaluation</p><p className="mt-1 font-display text-lg font-semibold">Run baseline and candidate</p><p className="mt-1 text-sm text-muted-foreground">Use the same dataset version to retain paired observations.</p><Link className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline" to={`/projects/${projectId}/runs`}>Review evaluations <ChevronRight className="size-4" aria-hidden="true" /></Link></li>
                <li className="border-t border-border pt-3"><p className="editorial-kicker text-muted-foreground">03 / Evidence</p><p className="mt-1 font-display text-lg font-semibold">Inspect the paired report</p><p className="mt-1 text-sm text-muted-foreground">When a comparison report is available, its interval, decision and item evidence appear here.</p></li>
              </ol>
            </div>
          ) : !isError && (
            <div className="grid gap-3">
              {data.items.map((report) => {
                const metric = report.metrics[0];
                const spec = metric ? metricDisplaySpec(metric) : undefined;
                const verdictVariant = report.verdict === "REGRESSION" ? "destructive" : report.verdict === "IMPROVEMENT" || report.verdict === "PASS" ? "success" : report.verdict === "INCONCLUSIVE" ? "warning" : "outline";
                return <Link key={report.id} to={`/projects/${projectId}/comparisons/${report.id}`} className="group block min-w-0 border border-border bg-background transition-[border-color,background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-primary/55 hover:bg-accent/30 hover:shadow-[0_8px_24px_-16px_rgba(14,47,29,.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transform-none">
                  <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.72fr)] lg:gap-6">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><GitCompareArrows className="size-4 text-primary" aria-hidden="true" /><span className="editorial-kicker text-muted-foreground">Paired comparison</span><Badge variant={verdictVariant}>{report.verdict}</Badge></div>
                      <h2 className="mt-3 flex flex-wrap items-baseline gap-x-2 font-display text-xl font-semibold leading-tight sm:text-2xl"><span>Baseline {report.baseline_run_id.slice(0, 8)}</span><span className="text-primary" aria-hidden="true">→</span><span>Candidate {report.candidate_run_id.slice(0, 8)}</span></h2>
                      <p className="mt-2 text-sm text-muted-foreground">{metric ? `${metric.name} · ${metric.sample_count ?? "Unknown"} paired observations` : "Metric evidence unavailable"}</p>
                      {report.summary && <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">{report.summary}</p>}
                      <p className="mt-4 break-all font-mono text-[11px] text-muted-foreground">Report {report.id}</p>
                    </div>
                    <div className="flex min-w-0 flex-col justify-between border-t border-border pt-3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                      <div className="grid grid-cols-2 gap-3">
                        <div><p className="editorial-kicker text-muted-foreground">Observed change</p><p className="mt-1 font-display text-2xl font-semibold tabular-nums">{metric && spec ? formatMetricChange(metric.diff, spec) : "Unavailable"}</p></div>
                        <div><p className="editorial-kicker text-muted-foreground">95% interval</p><p className="mt-1 font-mono text-xs leading-relaxed sm:text-sm">{metric && spec ? formatMetricInterval(metric.ci_lower, metric.ci_upper, spec) : "Unavailable"}</p></div>
                      </div>
                      {metric && spec && <div className="mt-2 min-w-0" aria-label="Observed difference and uncertainty plot"><StatisticalInterval label={`${metric.name} comparison`} estimate={metric.diff * spec.scale} lower={metric.ci_lower * spec.scale} upper={metric.ci_upper * spec.scale} tolerance={metric.tolerance === undefined ? undefined : metric.tolerance * spec.scale} unit={spec.changeUnit} decision={metric.decision} /></div>}
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3"><span className="text-xs text-muted-foreground">{report.metrics.length} metric{report.metrics.length === 1 ? "" : "s"} · {report.created_at ? new Date(report.created_at).toLocaleDateString() : "Date unavailable"}</span><span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">Inspect evidence <ArrowUpRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none" aria-hidden="true" /></span></div>
                    </div>
                  </div>
                </Link>;
              })}
            </div>
          )}
        </CardContent>
      </Card>
      {!!data?.items.length && <nav className="flex items-center justify-end gap-2" aria-label="Comparison report pages"><Button size="sm" variant="outline" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}><ChevronLeft className="size-4" aria-hidden="true" />Previous</Button><span className="min-w-20 text-center font-mono text-xs text-muted-foreground">Page {page} of {data.pages}</span><Button size="sm" variant="outline" onClick={() => setPage((value) => Math.min(data.pages, value + 1))} disabled={page >= data.pages}><ChevronRight className="size-4" aria-hidden="true" />Next</Button></nav>}
      <ComparisonCreateDialog projectId={projectId!} open={createOpen} onOpenChange={setCreateOpen} onCreated={(id) => navigate(`/projects/${projectId}/comparisons/${id}`)} />
    </div>
  );
}

function ComparisonCreateDialog({ projectId, open, onOpenChange, onCreated }: {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (id: string) => void;
}) {
  const [baselineId, setBaselineId] = useState("");
  const [candidateId, setCandidateId] = useState("");
  const [gatePolicyId, setGatePolicyId] = useState("");
  const [submitError, setSubmitError] = useState("");
  const { data: runPage, isLoading: runsLoading, isError: runsError } = useRuns(projectId, 1, 100);
  const { data: gatePage, isLoading: gatesLoading } = useGates(projectId, 1, 100);
  const createComparison = useCreateComparison(projectId);
  const completedRuns = useMemo(() => (runPage?.items ?? []).filter((run) => run.status === "COMPLETED"), [runPage?.items]);
  const baseline = completedRuns.find((run) => run.id === baselineId);
  const candidateOptions = baseline
    ? completedRuns.filter((run) => run.id !== baseline.id && run.dataset_version_id === baseline.dataset_version_id)
    : [];
  const policies = (gatePage?.items ?? []).filter((policy) => policy.enabled);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!baseline || !candidateOptions.some((run) => run.id === candidateId)) return;
    setSubmitError("");
    try {
      const created = await createComparison.mutateAsync({
        baseline_run_id: baseline.id,
        candidate_run_id: candidateId,
        dataset_version_id: baseline.dataset_version_id,
        ...(gatePolicyId ? { gate_policy_id: gatePolicyId } : {}),
      });
      onCreated(created.id);
    } catch {
      setSubmitError("The comparison could not be created. Confirm both completed runs use the same dataset version, then try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create paired comparison</DialogTitle>
          <DialogDescription>Choose completed runs from the same immutable dataset version. The report uses their verified paired item scores.</DialogDescription>
        </DialogHeader>
        {runsLoading || gatesLoading ? <div className="grid min-h-24 place-items-center" role="status"><Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" /><span className="sr-only">Loading completed runs and quality gates</span></div> : runsError ? <p role="alert" className="text-sm text-destructive">Completed runs could not be loaded. Close this dialog and retry.</p> : completedRuns.length < 2 ? <p role="status" className="border border-dashed border-border p-4 text-sm text-muted-foreground">At least two completed runs are required. Create and complete another evaluation on a dataset version already used by a completed run.</p> : (
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="comparison-baseline-run">Baseline run</Label>
                <select id="comparison-baseline-run" className="h-10 w-full border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring" value={baselineId} onChange={(event) => { setBaselineId(event.target.value); setCandidateId(""); }} required>
                  <option value="">Choose completed run</option>
                  {completedRuns.map((run) => <option key={run.id} value={run.id}>{run.id.slice(0, 12)} · {run.completed_items}/{run.total_items} items</option>)}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="comparison-candidate-run">Candidate run</Label>
                <select id="comparison-candidate-run" className="h-10 w-full border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring" value={candidateId} onChange={(event) => setCandidateId(event.target.value)} disabled={!baseline || candidateOptions.length === 0} required>
                  <option value="">{baseline ? "Choose matching run" : "Choose a baseline first"}</option>
                  {candidateOptions.map((run) => <option key={run.id} value={run.id}>{run.id.slice(0, 12)} · {run.completed_items}/{run.total_items} items</option>)}
                </select>
              </div>
            </div>
            {baseline && candidateOptions.length === 0 && <p className="text-sm text-muted-foreground" role="status">No other completed run uses this dataset version. Choose a different baseline or complete a matching evaluation.</p>}
            <div className="grid gap-2">
              <Label htmlFor="comparison-gate-policy">Quality gate policy <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <select id="comparison-gate-policy" className="h-10 w-full border border-border bg-surface px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring" value={gatePolicyId} onChange={(event) => setGatePolicyId(event.target.value)}>
                <option value="">No gate policy</option>
                {policies.map((policy) => <option key={policy.id} value={policy.id}>{policy.name}</option>)}
              </select>
            </div>
            {submitError && <p role="alert" className="text-sm text-destructive">{submitError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={!baseline || !candidateOptions.some((run) => run.id === candidateId) || createComparison.isPending} loading={createComparison.isPending}>Create comparison</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ComparisonPage() {
  const reducedMotion = useReducedMotion();
  const { projectId, comparisonId } = useParams<{ projectId: string; comparisonId: string }>();
  const [page, setPage] = useState(1);
  const [metricName, setMetricName] = useState("");
  const pageSize = 10;
  const { data: comparison, isLoading, isError, refetch } = useComparison(projectId!, comparisonId!);
  const { data: baselineItems, isLoading: baselineLoading, isError: baselineError } = useRunItems(projectId!, comparison?.baseline_run_id ?? "", page, pageSize);
  const { data: candidateItems, isLoading: candidateLoading, isError: candidateError } = useRunItems(projectId!, comparison?.candidate_run_id ?? "", page, pageSize);

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (isError) return <Card role="alert" className="rounded-none"><CardHeader><AtlasIllustration scene="unavailable" compact className="mb-3 max-w-[30rem]"/><h1 className="font-display text-3xl font-bold">Comparison unavailable</h1><p className="text-sm text-muted-foreground">The report could not be loaded. Check project access or retry the request.</p></CardHeader><CardContent className="flex flex-wrap gap-3"><Button variant="outline" onClick={() => void refetch()}>Retry report</Button><Link className="inline-flex min-h-9 items-center justify-center border border-transparent px-3 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" to={`/projects/${projectId}/comparisons`}>Back to comparisons</Link></CardContent></Card>;
  if (!comparison) return <Card role="status" className="rounded-none"><CardHeader><AtlasIllustration scene="error" compact className="mb-3 max-w-[30rem]"/><h1 className="font-display text-3xl font-bold">Comparison unavailable</h1><p className="text-sm text-muted-foreground">The report was not found or is not available in this project.</p></CardHeader><CardContent><Link className="inline-flex min-h-9 items-center justify-center border border-border bg-background px-3 text-sm font-medium transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" to={`/projects/${projectId}/comparisons`}>Back to comparisons</Link></CardContent></Card>;
  const primaryMetric = comparison.metrics.find((metric) => metric.name === metricName) ?? comparison.metrics[0];
  const baselineTotal = baselineItems?.total ?? 0;
  const candidateTotal = candidateItems?.total ?? 0;
  const evidenceTotal = Math.min(baselineTotal, candidateTotal);
  const totalPages = Math.max(1, Math.ceil(evidenceTotal / pageSize));
  const baselineByItem = new Map((baselineItems?.items ?? []).map((item) => [item.dataset_item_id, item]));
  const pairedItems = (candidateItems?.items ?? []).flatMap((candidate) => {
    const baseline = baselineByItem.get(candidate.dataset_item_id);
    const baselineValue = baseline?.scores.find((score) => score.name === primaryMetric?.name)?.value;
    const candidateValue = candidate.scores.find((score) => score.name === primaryMetric?.name)?.value;
    return baseline && Number.isFinite(baselineValue) && Number.isFinite(candidateValue)
      ? [{ id: candidate.dataset_item_id, baseline: baselineValue as number, candidate: candidateValue as number, delta: (candidateValue as number) - (baselineValue as number), input: candidate.input }]
      : [];
  }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const distinctPairCoordinates = new Set(pairedItems.map((item) => `${item.baseline}|${item.candidate}`)).size;
  const scoreValues = pairedItems.flatMap((item) => [item.baseline, item.candidate]);
  const scoreMin = scoreValues.length ? Math.min(...scoreValues, primaryMetric?.baseline_value ?? 0, primaryMetric?.candidate_value ?? 0) : 0;
  const scoreMax = scoreValues.length ? Math.max(...scoreValues, primaryMetric?.baseline_value ?? 1, primaryMetric?.candidate_value ?? 1) : 1;
  const scorePadding = Math.max((scoreMax - scoreMin) * 0.08, 0.01);
  const scoreDomain: [number, number] = [scoreMin - scorePadding, scoreMax + scorePadding];


  const getVerdictBadge = (verdict: string) => {
    switch (verdict) {
      case "REGRESSION": return <Badge variant="destructive">REGRESSION</Badge>;
      case "IMPROVEMENT": return <Badge variant="success">IMPROVEMENT</Badge>;
      case "PASS": return <Badge variant="default">PASS</Badge>;
      case "INCONCLUSIVE": return <Badge variant="warning">INCONCLUSIVE</Badge>;
      default: return <Badge variant="outline">{verdict}</Badge>;
    }
  };

  const primarySpec = metricDisplaySpec(primaryMetric);
  const metricDecision = primaryMetric.decision ?? comparison.verdict;
  const itemEvidenceIncomplete = baselineTotal !== candidateTotal || (primaryMetric.sample_count !== undefined && evidenceTotal !== primaryMetric.sample_count);

  return (
    <div className="space-y-2">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-2">
        <div className="min-w-0">
          <p className="editorial-kicker text-muted-foreground">Radar Atlas / Comparison detail</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Baseline {comparison.baseline_run_id.slice(0, 8)} <span aria-hidden="true">→</span> Candidate {comparison.candidate_run_id.slice(0, 8)}</h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground">Dataset version: {comparison.dataset_version_id} · Report: {comparisonId} · {primaryMetric.name}</p>
        </div>
        <div className="flex items-center gap-3">{getVerdictBadge(comparison.verdict)}</div>
      </header>

      <dl className="grid overflow-hidden border-y border-border bg-surface sm:grid-cols-2 xl:grid-cols-5" aria-label="Baseline and candidate comparison summary">
        {[
          ["Baseline", formatMetricLevel(primaryMetric.baseline_value, primarySpec)],
          ["Candidate", formatMetricLevel(primaryMetric.candidate_value, primarySpec)],
          ["Difference", formatMetricChange(primaryMetric.diff, primarySpec)],
          ["95% confidence interval", formatMetricInterval(primaryMetric.ci_lower, primaryMetric.ci_upper, primarySpec)],
          ["Decision", metricDecision],
        ].map(([label, value]) => <div key={label} className="min-w-0 border-b border-r border-border px-3 py-1.5 last:border-r-0 sm:border-b-0"><dt className="editorial-kicker text-muted-foreground">{label}</dt><dd className={`mt-1 break-words font-display text-xl font-bold ${label === "Difference" && primaryMetric.decision === "REGRESSION" ? "text-regression" : ""}`}>{value}</dd></div>)}
      </dl>

      <section className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-l-2 bg-surface px-3 py-1.5 ${metricDecision === "REGRESSION" ? "border-regression" : metricDecision === "IMPROVEMENT" || metricDecision === "PASS" ? "border-ok" : "border-inconclusive"}`} aria-label="Decision rationale">
        <p className="min-w-0 flex-1 text-sm"><strong>Decision basis for {primaryMetric.name}:</strong> {primaryMetric.details || `${metricDecision} under the configured metric direction and practical tolerance.`}</p>
        <p className="font-mono text-xs text-muted-foreground">n={primaryMetric.sample_count ?? "Unavailable"} · {primaryMetric.test_method ?? "Test unavailable"} · adjusted p={primaryMetric.adjusted_p_value.toPrecision(3)} · tolerance={primaryMetric.tolerance === undefined ? "Unavailable" : formatMetricTolerance(primaryMetric.tolerance, primarySpec)}</p>
      </section>

      <section className="grid items-start gap-3 xl:grid-cols-[1.08fr_0.92fr]" aria-label="Paired observations and uncertainty">
        <Card className="min-w-0 rounded-none shadow-none">
          <CardHeader className="flex flex-wrap flex-row items-end justify-between gap-2 border-b border-border py-1.5">
            <div><CardTitle className="font-display text-xl">Paired observations</CardTitle><p className="text-xs text-muted-foreground">Each dot is the same dataset item in both runs; the diagonal marks equal scores.</p></div>
            <label className="grid gap-1 text-xs text-muted-foreground">Metric<select className="h-8 min-w-40 border border-border bg-surface px-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring" value={primaryMetric.name} disabled={comparison.metrics.length < 2} onChange={(event) => { setMetricName(event.target.value); setPage(1); }}>{comparison.metrics.map((metric) => <option key={metric.name} value={metric.name}>{metric.name}</option>)}</select></label>
          </CardHeader>
          <CardContent className="pt-1">
            {baselineLoading || candidateLoading ? <div className="grid h-56 place-items-center" role="status"><Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" /><span className="sr-only">Loading matched item evidence</span></div> : baselineError || candidateError ? <div className="flex flex-wrap items-center justify-between gap-3 py-8 text-sm" role="alert"><span>Matched item details could not be loaded. Aggregate statistics are still available.</span><Button variant="outline" size="sm" onClick={() => { void refetch(); }}>Retry report</Button></div> : pairedItems.length ? <><div className="h-56 min-w-0" role="img" aria-label={`Paired ${primaryMetric.name} observations for ${pairedItems.length} visible matched items on page ${page} of ${totalPages}; aggregate sample count ${primaryMetric.sample_count ?? "unavailable"}. Candidate values below the equality line are lower.`}><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ top: 8, right: 14, bottom: 18, left: 8 }}><CartesianGrid strokeDasharray="3 4" stroke="#a9ad99" /><XAxis type="number" dataKey="baseline" name="Baseline" domain={scoreDomain} tickFormatter={(value: number) => formatMetricLevel(value, primarySpec)} tick={{ fill: "#526158", fontSize: 11 }} label={{ value: `Baseline (${primarySpec.levelUnit.trim() || "value"})`, position: "insideBottom", offset: -12 }} /><YAxis type="number" dataKey="candidate" name="Candidate" domain={scoreDomain} tickFormatter={(value: number) => formatMetricLevel(value, primarySpec)} tick={{ fill: "#526158", fontSize: 11 }} label={{ value: `Candidate (${primarySpec.levelUnit.trim() || "value"})`, angle: -90, position: "insideLeft" }} /><ZAxis range={[32, 32]} /><ReferenceLine segment={[{ x: scoreDomain[0], y: scoreDomain[0] }, { x: scoreDomain[1], y: scoreDomain[1] }]} stroke="#192d24" strokeDasharray="5 4" /><Tooltip cursor={{ strokeDasharray: "3 3" }} formatter={(value: unknown, name: unknown) => [formatMetricLevel(Number(value), primarySpec), String(name)]} /><Scatter data={pairedItems} fill="#286345" isAnimationActive={!reducedMotion} animationDuration={420} /></ScatterChart></ResponsiveContainer></div><p className="mt-1 text-xs text-muted-foreground">Page {page} contains {pairedItems.length} matched item values. The aggregate test uses n={primaryMetric.sample_count ?? "unavailable"}.{distinctPairCoordinates < pairedItems.length ? ` ${pairedItems.length} points occupy ${distinctPairCoordinates} distinct chart ${distinctPairCoordinates === 1 ? "position" : "positions"}; overlapping points are listed individually below.` : ""}</p></> : <div className="grid min-h-52 place-items-center gap-3 text-center text-sm text-muted-foreground"><AtlasIllustration scene="evidence" compact className="w-full max-w-[24rem]"/><div><p>Paired item scores are unavailable</p><p className="mt-1 text-xs">The aggregate report remains available; no item values are estimated.</p></div></div>}
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-none shadow-none">
          <CardHeader className="border-b border-border py-1.5"><CardTitle className="font-display text-xl">Estimated difference and uncertainty</CardTitle><p className="text-xs text-muted-foreground">Candidate minus baseline. Zero marks no change; dashed marks show the configured practical tolerance.</p></CardHeader>
          <CardContent className="space-y-1 divide-y divide-border pt-1">{comparison.metrics.map((metric) => { const spec = metricDisplaySpec(metric); return <div key={metric.name} className="py-1"><div className="flex flex-wrap items-baseline justify-between gap-x-3"><p className="text-sm font-semibold">{metric.name}</p><p className="font-mono text-xs">Δ {formatMetricChange(metric.diff, spec)} · n={metric.sample_count ?? "Unavailable"}</p></div><StatisticalInterval label={metric.name} estimate={metric.diff * spec.scale} lower={metric.ci_lower * spec.scale} upper={metric.ci_upper * spec.scale} tolerance={metric.tolerance === undefined ? undefined : metric.tolerance * spec.scale} unit={spec.changeUnit} decision={metric.decision} /></div>; })}</CardContent>
        </Card>
      </section>

      <section aria-labelledby="metric-evidence-heading" className="border-t border-border pt-1">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2"><div><h2 id="metric-evidence-heading" className="font-display text-xl font-bold">Metric evidence</h2><p className="text-xs text-muted-foreground">Statistical significance, practical tolerance and the release decision are shown separately.</p></div><span className="font-mono text-xs text-muted-foreground">{comparison.metrics.length} metric{comparison.metrics.length === 1 ? "" : "s"} · {primaryMetric.correction_method ?? "correction unavailable"}</span></div>
        <p className="mb-1 text-right text-[11px] text-muted-foreground sm:hidden">Swipe or focus the table and use the arrow keys to view all columns.</p>
        <div className="overflow-x-auto border-y border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" role="region" aria-label="Scrollable metric evidence table" tabIndex={0}>
          <table className="w-full min-w-[68rem] text-left text-xs"><caption className="sr-only">Metric estimates and statistical evidence for this comparison</caption>
            <thead><tr className="border-b border-border font-mono uppercase text-muted-foreground">{["Metric", "Direction", "Baseline", "Candidate", "Difference", "95% interval", "Pairs", "Tolerance", "Raw p", "Adjusted p", "Method", "Decision"].map((label) => <th key={label} scope="col" className="px-2 py-1 font-medium">{label}</th>)}</tr></thead>
            <tbody>{comparison.metrics.map((metric) => { const spec = metricDisplaySpec(metric); return <tr key={metric.name} className="border-b border-border align-top last:border-0"><th scope="row" className="px-2 py-1 font-semibold">{metric.name}<span className="mt-0.5 block font-normal text-muted-foreground">{metric.is_binary ? "Binary" : "Continuous"}</span></th><td className="px-2 py-1">{metric.higher_is_better === undefined ? "Unavailable" : metric.higher_is_better ? "Higher better" : "Lower better"}</td><td className="px-2 py-1 font-mono">{formatMetricLevel(metric.baseline_value, spec)}</td><td className="px-2 py-1 font-mono">{formatMetricLevel(metric.candidate_value, spec)}</td><td className="px-2 py-1 font-mono font-semibold">{formatMetricChange(metric.diff, spec)}</td><td className="px-2 py-1 font-mono">{formatMetricInterval(metric.ci_lower, metric.ci_upper, spec)}</td><td className="px-2 py-1 font-mono">{metric.sample_count ?? "Unavailable"}</td><td className="px-2 py-1 font-mono">{metric.tolerance === undefined ? "Unavailable" : formatMetricTolerance(metric.tolerance, spec)}</td><td className="px-2 py-1 font-mono">{metric.p_value.toPrecision(3)}</td><td className="px-2 py-1 font-mono">{metric.adjusted_p_value.toPrecision(3)}</td><td className="px-2 py-1">{metric.test_method ?? "Unavailable"}<span className="mt-0.5 block text-muted-foreground">{metric.correction_method ?? "No correction data"}</span></td><td className="px-2 py-1">{metric.decision ?? "INCONCLUSIVE"}</td></tr>; })}</tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="item-evidence-heading" className="border-t border-border pt-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><div><h2 id="item-evidence-heading" className="font-display text-xl font-bold">Paired item evidence</h2><p className="text-xs text-muted-foreground">Matched by stable dataset item ID; values come from the baseline and candidate run item APIs.</p></div><span className="font-mono text-xs text-muted-foreground">Showing {pairedItems.length} of {evidenceTotal} matched items</span></div>
        {itemEvidenceIncomplete && <p className="mt-1 border-l-2 border-inconclusive pl-2 text-xs text-muted-foreground" role="status">Run item totals differ from the comparison sample count. The page shows only verified matched pairs and does not infer missing evidence.</p>}
        {pairedItems.length ? <><p className="mt-2 text-right text-[11px] text-muted-foreground sm:hidden">Swipe or focus the table and use the arrow keys to view all columns.</p><div className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" role="region" aria-label="Scrollable paired item evidence table" tabIndex={0}><table className="w-full min-w-[40rem] text-sm"><caption className="sr-only">Paired baseline and candidate item evidence for the current page</caption><thead><tr className="border-y border-border text-left font-mono text-xs uppercase"><th scope="col" className="p-2">Dataset item</th><th scope="col" className="p-2">Baseline</th><th scope="col" className="p-2">Candidate</th><th scope="col" className="p-2">Difference</th><th scope="col" className="p-2">Input excerpt</th></tr></thead><tbody>{pairedItems.map((item) => { const outcome = metricChangeOutcome(item.delta, primaryMetric.higher_is_better); return <tr key={item.id} className="border-b border-border"><th scope="row" className="p-2 text-left font-mono">{item.id.slice(0, 16)}</th><td className="p-2 font-mono">{formatMetricLevel(item.baseline, primarySpec)}</td><td className="p-2 font-mono">{formatMetricLevel(item.candidate, primarySpec)}</td><td className={`p-2 font-mono font-semibold ${outcome === "regression" ? "text-regression" : outcome === "improvement" ? "text-ok" : ""}`}>{formatMetricChange(item.delta, primarySpec)}</td><td className="max-w-sm truncate p-2 text-muted-foreground" title={item.input}>{item.input || "No input excerpt supplied"}</td></tr>; })}</tbody></table></div></> : !baselineLoading && !candidateLoading && <p className="mt-2 border border-dashed border-border p-4 text-sm text-muted-foreground">This API page contains no matched score pairs. Aggregate values remain separate from item-level evidence.</p>}
        <nav className="mt-2 flex items-center justify-end gap-2" aria-label="Item evidence pages"><Button variant="outline" size="sm" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || baselineLoading || candidateLoading}><ChevronLeft className="size-4" aria-hidden="true" />Previous</Button><span className="min-w-20 text-center font-mono text-xs text-muted-foreground">Page {page} of {totalPages}</span><Button variant="outline" size="sm" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages || baselineLoading || candidateLoading}><ChevronRight className="size-4" aria-hidden="true" />Next</Button></nav>
      </section>
    </div>
  );
}
