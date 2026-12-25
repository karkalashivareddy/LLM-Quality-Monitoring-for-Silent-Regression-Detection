"use client";

import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { useComparison, useComparisons, useRunItems } from "@/api/hooks";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, ZAxis, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { StatisticalInterval } from "@/components/statistical-interval";
import { useReducedMotion } from "framer-motion";
import { formatMetricChange, formatMetricInterval, formatMetricLevel, formatMetricTolerance, metricDisplaySpec } from "@/lib/metric-display";

export function ComparisonsListPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useComparisons(projectId!, page, 20);
  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  return (
    <div className="space-y-3">
      <div>
        <h1 className="font-display text-3xl font-bold">Comparisons</h1>
        <p className="text-sm text-muted-foreground">Paired baseline and candidate reports for this project.</p>
      </div>
      <Card className="rounded-none shadow-none">
        <CardHeader className="border-b border-border py-3"><CardTitle className="font-display text-xl">Reports ({data?.total || 0})</CardTitle></CardHeader>
        <CardContent className="space-y-2 pt-2">
          {isError ? <div className="flex items-center justify-between gap-3 py-4 text-sm" role="alert"><span>Comparison reports could not be loaded.</span><Button variant="outline" size="sm" onClick={() => void refetch()}>Retry</Button></div> : null}
          {!isError && (!data?.items?.length) ? (
            <div className="border border-dashed border-border bg-surface px-4 py-5">
              <p className="font-display text-xl font-semibold">No paired comparison yet</p>
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">A report appears after baseline and candidate runs use the same dataset version. These steps show where to prepare and inspect that evidence.</p>
              <ol className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <li className="border-t border-border pt-3"><p className="editorial-kicker text-muted-foreground">01 / Dataset</p><p className="mt-1 font-display text-lg font-semibold">Create paired evaluation items</p><p className="mt-1 text-sm text-muted-foreground">Give each case a stable item ID so both runs can be matched.</p><Link className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline" to={`/projects/${projectId}/datasets`}>Prepare a dataset <ChevronRight className="size-4" aria-hidden="true" /></Link></li>
                <li className="border-t border-border pt-3"><p className="editorial-kicker text-muted-foreground">02 / Evaluation</p><p className="mt-1 font-display text-lg font-semibold">Run baseline and candidate</p><p className="mt-1 text-sm text-muted-foreground">Use the same dataset version to retain paired observations.</p><Link className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline" to={`/projects/${projectId}/runs`}>Review evaluations <ChevronRight className="size-4" aria-hidden="true" /></Link></li>
                <li className="border-t border-border pt-3"><p className="editorial-kicker text-muted-foreground">03 / Evidence</p><p className="mt-1 font-display text-lg font-semibold">Inspect the paired report</p><p className="mt-1 text-sm text-muted-foreground">When a comparison report is available, its interval, decision and item evidence appear here.</p></li>
              </ol>
            </div>
          ) : !isError && (
            <div className="divide-y divide-border">
              {data.items.map((c) => (
                <button key={c.id} className="flex w-full items-center justify-between gap-4 px-2 py-3 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring" onClick={() => navigate(`/projects/${projectId}/comparisons/${c.id}`)}>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-medium">{c.id}</div>
                      <div className="text-xs text-muted-foreground">Baseline {c.baseline_run_id.slice(0,8)}... vs Candidate {c.candidate_run_id.slice(0,8)}...</div>
                    </div>
                    <div className="shrink-0 font-mono text-xs font-bold">{c.verdict}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {!!data?.items.length && <nav className="flex items-center justify-end gap-2" aria-label="Comparison report pages"><Button size="sm" variant="outline" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}><ChevronLeft className="size-4" aria-hidden="true" />Previous</Button><span className="min-w-20 text-center font-mono text-xs text-muted-foreground">Page {page} of {data.pages}</span><Button size="sm" variant="outline" onClick={() => setPage((value) => Math.min(data.pages, value + 1))} disabled={page >= data.pages}><ChevronRight className="size-4" aria-hidden="true" />Next</Button></nav>}
    </div>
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

  if (isError) return <Card role="alert" className="rounded-none"><CardHeader><CardTitle>Comparison unavailable</CardTitle><p className="text-sm text-muted-foreground">The report could not be loaded. Check project access or retry the request.</p></CardHeader><CardContent><Button variant="outline" onClick={() => void refetch()}>Retry report</Button></CardContent></Card>;
  if (!comparison) return <p role="status" className="p-4 text-sm text-muted-foreground">The report was not found or is not available in this project.</p>;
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

      <section className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-l-2 border-regression bg-surface px-3 py-1.5" aria-label="Decision rationale">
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
            {baselineLoading || candidateLoading ? <div className="grid h-56 place-items-center" role="status"><Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" /><span className="sr-only">Loading matched item evidence</span></div> : baselineError || candidateError ? <div className="flex flex-wrap items-center justify-between gap-3 py-8 text-sm" role="alert"><span>Matched item details could not be loaded. Aggregate statistics are still available.</span><Button variant="outline" size="sm" onClick={() => { void refetch(); }}>Retry report</Button></div> : pairedItems.length ? <><div className="h-56 min-w-0" role="img" aria-label={`Paired ${primaryMetric.name} observations for ${pairedItems.length} visible matched items on page ${page} of ${totalPages}; aggregate sample count ${primaryMetric.sample_count ?? "unavailable"}. Candidate values below the equality line are lower.`}><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ top: 8, right: 14, bottom: 18, left: 8 }}><CartesianGrid strokeDasharray="3 4" stroke="#a9ad99" /><XAxis type="number" dataKey="baseline" name="Baseline" domain={scoreDomain} tickFormatter={(value: number) => formatMetricLevel(value, primarySpec)} tick={{ fill: "#526158", fontSize: 11 }} label={{ value: `Baseline (${primarySpec.levelUnit.trim() || "value"})`, position: "insideBottom", offset: -12 }} /><YAxis type="number" dataKey="candidate" name="Candidate" domain={scoreDomain} tickFormatter={(value: number) => formatMetricLevel(value, primarySpec)} tick={{ fill: "#526158", fontSize: 11 }} label={{ value: `Candidate (${primarySpec.levelUnit.trim() || "value"})`, angle: -90, position: "insideLeft" }} /><ZAxis range={[32, 32]} /><ReferenceLine segment={[{ x: scoreDomain[0], y: scoreDomain[0] }, { x: scoreDomain[1], y: scoreDomain[1] }]} stroke="#192d24" strokeDasharray="5 4" /><Tooltip cursor={{ strokeDasharray: "3 3" }} formatter={(value: unknown, name: unknown) => [formatMetricLevel(Number(value), primarySpec), String(name)]} /><Scatter data={pairedItems} fill="#286345" isAnimationActive={!reducedMotion} animationDuration={420} /></ScatterChart></ResponsiveContainer></div><p className="mt-1 text-xs text-muted-foreground">Page {page} contains {pairedItems.length} matched item values. The aggregate test uses n={primaryMetric.sample_count ?? "unavailable"}.</p></> : <div className="grid min-h-52 place-items-center text-center text-sm text-muted-foreground"><div><p>Paired item scores are unavailable</p><p className="mt-1 text-xs">The aggregate report remains available; no item values are estimated.</p></div></div>}
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-none shadow-none">
          <CardHeader className="border-b border-border py-1.5"><CardTitle className="font-display text-xl">Estimated difference and uncertainty</CardTitle><p className="text-xs text-muted-foreground">Candidate minus baseline. Zero marks no change; dashed marks show the configured practical tolerance.</p></CardHeader>
          <CardContent className="space-y-1 divide-y divide-border pt-1">{comparison.metrics.map((metric) => { const spec = metricDisplaySpec(metric); return <div key={metric.name} className="py-1"><div className="flex flex-wrap items-baseline justify-between gap-x-3"><p className="text-sm font-semibold">{metric.name}</p><p className="font-mono text-xs">Δ {formatMetricChange(metric.diff, spec)} · n={metric.sample_count ?? "Unavailable"}</p></div><StatisticalInterval label={metric.name} estimate={metric.diff * spec.scale} lower={metric.ci_lower * spec.scale} upper={metric.ci_upper * spec.scale} tolerance={metric.tolerance === undefined ? undefined : metric.tolerance * spec.scale} unit={spec.changeUnit} decision={metric.decision} /></div>; })}</CardContent>
        </Card>
      </section>

      <section aria-labelledby="metric-evidence-heading" className="border-t border-border pt-1">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2"><div><h2 id="metric-evidence-heading" className="font-display text-xl font-bold">Metric evidence</h2><p className="text-xs text-muted-foreground">Statistical significance, practical tolerance and the release decision are shown separately.</p></div><span className="font-mono text-xs text-muted-foreground">{comparison.metrics.length} metric{comparison.metrics.length === 1 ? "" : "s"} · {primaryMetric.correction_method ?? "correction unavailable"}</span></div>
        <div className="overflow-x-auto border-y border-border" role="region" aria-label="Scrollable metric evidence table" tabIndex={0}>
          <table className="w-full min-w-[68rem] text-left text-xs"><caption className="sr-only">Metric estimates and statistical evidence for this comparison</caption>
            <thead><tr className="border-b border-border font-mono uppercase text-muted-foreground">{["Metric", "Direction", "Baseline", "Candidate", "Difference", "95% interval", "Pairs", "Tolerance", "Raw p", "Adjusted p", "Method", "Decision"].map((label) => <th key={label} scope="col" className="px-2 py-1 font-medium">{label}</th>)}</tr></thead>
            <tbody>{comparison.metrics.map((metric) => { const spec = metricDisplaySpec(metric); return <tr key={metric.name} className="border-b border-border align-top last:border-0"><th scope="row" className="px-2 py-1 font-semibold">{metric.name}<span className="mt-0.5 block font-normal text-muted-foreground">{metric.is_binary ? "Binary" : "Continuous"}</span></th><td className="px-2 py-1">{metric.higher_is_better === undefined ? "Unavailable" : metric.higher_is_better ? "Higher better" : "Lower better"}</td><td className="px-2 py-1 font-mono">{formatMetricLevel(metric.baseline_value, spec)}</td><td className="px-2 py-1 font-mono">{formatMetricLevel(metric.candidate_value, spec)}</td><td className="px-2 py-1 font-mono font-semibold">{formatMetricChange(metric.diff, spec)}</td><td className="px-2 py-1 font-mono">{formatMetricInterval(metric.ci_lower, metric.ci_upper, spec)}</td><td className="px-2 py-1 font-mono">{metric.sample_count ?? "Unavailable"}</td><td className="px-2 py-1 font-mono">{metric.tolerance === undefined ? "Unavailable" : formatMetricTolerance(metric.tolerance, spec)}</td><td className="px-2 py-1 font-mono">{metric.p_value.toPrecision(3)}</td><td className="px-2 py-1 font-mono">{metric.adjusted_p_value.toPrecision(3)}</td><td className="px-2 py-1">{metric.test_method ?? "Unavailable"}<span className="mt-0.5 block text-muted-foreground">{metric.correction_method ?? "No correction data"}</span></td><td className="px-2 py-1">{metric.decision ?? "INCONCLUSIVE"}</td></tr>; })}</tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="item-evidence-heading" className="border-t border-border pt-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><div><h2 id="item-evidence-heading" className="font-display text-xl font-bold">Paired item evidence</h2><p className="text-xs text-muted-foreground">Matched by stable dataset item ID; values come from the baseline and candidate run item APIs.</p></div><span className="font-mono text-xs text-muted-foreground">Showing {pairedItems.length} of {evidenceTotal} matched items</span></div>
        {itemEvidenceIncomplete && <p className="mt-1 border-l-2 border-inconclusive pl-2 text-xs text-muted-foreground" role="status">Run item totals differ from the comparison sample count. The page shows only verified matched pairs and does not infer missing evidence.</p>}
        {pairedItems.length ? <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[40rem] text-sm"><caption className="sr-only">Paired baseline and candidate item evidence for the current page</caption><thead><tr className="border-y border-border text-left font-mono text-xs uppercase"><th scope="col" className="p-2">Dataset item</th><th scope="col" className="p-2">Baseline</th><th scope="col" className="p-2">Candidate</th><th scope="col" className="p-2">Difference</th><th scope="col" className="p-2">Input excerpt</th></tr></thead><tbody>{pairedItems.map((item) => <tr key={item.id} className="border-b border-border"><th scope="row" className="p-2 text-left font-mono">{item.id.slice(0, 16)}</th><td className="p-2 font-mono">{formatMetricLevel(item.baseline, primarySpec)}</td><td className="p-2 font-mono">{formatMetricLevel(item.candidate, primarySpec)}</td><td className={`p-2 font-mono font-semibold ${item.delta < 0 ? "text-regression" : item.delta > 0 ? "text-ok" : ""}`}>{formatMetricChange(item.delta, primarySpec)}</td><td className="max-w-sm truncate p-2 text-muted-foreground" title={item.input}>{item.input || "No input excerpt supplied"}</td></tr>)}</tbody></table></div> : !baselineLoading && !candidateLoading && <p className="mt-2 border border-dashed border-border p-4 text-sm text-muted-foreground">This API page contains no matched score pairs. Aggregate values remain separate from item-level evidence.</p>}
        <nav className="mt-2 flex items-center justify-end gap-2" aria-label="Item evidence pages"><Button variant="outline" size="sm" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || baselineLoading || candidateLoading}><ChevronLeft className="size-4" aria-hidden="true" />Previous</Button><span className="min-w-20 text-center font-mono text-xs text-muted-foreground">Page {page} of {totalPages}</span><Button variant="outline" size="sm" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages || baselineLoading || candidateLoading}><ChevronRight className="size-4" aria-hidden="true" />Next</Button></nav>
      </section>
    </div>
  );
}
