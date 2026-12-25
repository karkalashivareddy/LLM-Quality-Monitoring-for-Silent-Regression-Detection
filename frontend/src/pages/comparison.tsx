"use client";

import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { useComparison, useComparisons, useRunItems } from "@/api/hooks";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, ZAxis, ReferenceLine } from "recharts";
import { Loader2, ArrowUp, AlertTriangle, CheckCircle2, HelpCircle } from "lucide-react";

export function ComparisonsListPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [page, _setPage] = useState(1); void _setPage;
  const { data, isLoading } = useComparisons(projectId!, page, 20);
  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">Comparisons</h1>
        <p className="text-muted-foreground">Compare baseline and candidate runs.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Reports ({data?.total || 0})</CardTitle></CardHeader>
        <CardContent>
          {(!data?.items?.length) ? (
            <p className="text-muted-foreground">No comparisons yet. Create one from the API/workflow when runs are available.</p>
          ) : (
            <div className="space-y-2">
              {data.items.map((c) => (
                <button key={c.id} className="w-full text-left p-3 border rounded-md hover:bg-muted/50" onClick={() => navigate(`/projects/${projectId}/comparisons/${c.id}`)}>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-medium">{c.id}</div>
                      <div className="text-xs text-muted-foreground">Baseline {c.baseline_run_id.slice(0,8)}... vs Candidate {c.candidate_run_id.slice(0,8)}...</div>
                    </div>
                    <div className="text-sm">{c.verdict}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function ComparisonPage() {
  const { projectId, comparisonId } = useParams<{ projectId: string; comparisonId: string }>();
  const { data: comparison, isLoading } = useComparison(projectId!, comparisonId!);
  const { data: baselineItems } = useRunItems(projectId!, comparison?.baseline_run_id ?? "", 1, 200);
  const { data: candidateItems } = useRunItems(projectId!, comparison?.candidate_run_id ?? "", 1, 200);

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!comparison) return null;
  const primaryMetric = comparison.metrics[0];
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
  const evidenceRange = Math.max(0.01, ...comparison.metrics.flatMap((metric) => [
    Math.abs(metric.ci_lower), Math.abs(metric.ci_upper), Math.abs(metric.diff),
  ])) * 1.15;

  const getVerdictBadge = (verdict: string) => {
    switch (verdict) {
      case "REGRESSION": return <Badge variant="destructive">REGRESSION</Badge>;
      case "IMPROVEMENT": return <Badge variant="success">IMPROVEMENT</Badge>;
      case "PASS": return <Badge variant="default">PASS</Badge>;
      case "INCONCLUSIVE": return <Badge variant="warning">INCONCLUSIVE</Badge>;
      default: return <Badge variant="outline">{verdict}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="editorial-kicker text-muted-foreground">Radar Atlas / Comparison detail</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Comparison {comparison.baseline_run_id.slice(0, 8)} → {comparison.candidate_run_id.slice(0, 8)}</h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground">Dataset: {comparison.dataset_version_id} <span className="px-1">|</span> Report: {comparisonId}</p>
        </div>
        <div className="flex items-center gap-4">
          {getVerdictBadge(comparison.verdict)}
        </div>
      </div>

      {primaryMetric && <dl className="grid overflow-hidden border-y border-border sm:grid-cols-2 xl:grid-cols-4" aria-label="Comparison summary">
        {[['Baseline', primaryMetric.baseline_value.toFixed(3)], ['Candidate', primaryMetric.candidate_value.toFixed(3)], ['Difference', `${primaryMetric.diff > 0 ? '+' : ''}${primaryMetric.diff.toFixed(3)}`], ['Verdict', comparison.verdict]].map(([label, value]) => <div key={label} className="border-b border-r border-border px-3 py-2.5 xl:border-b-0"><dt className="editorial-kicker text-muted-foreground">{label}</dt><dd className={`mt-1 font-display text-xl font-bold ${label === 'Difference' && primaryMetric.decision === 'REGRESSION' ? 'text-regression' : ''}`}>{value}</dd></div>)}
      </dl>}

      {(comparison.summary || comparison.samples_needed > 0) && <p className="border-l-2 border-border pl-3 text-xs text-muted-foreground">
        {comparison.summary}{comparison.samples_needed > 0 ? ` · ${comparison.samples_needed} more samples needed for target power` : ""}
      </p>}

      <section className="grid gap-3 xl:grid-cols-2" aria-label="Paired comparison visuals">
        <Card className="min-w-0 rounded-none shadow-none">
          <CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-xl">Paired quality: candidate vs. baseline</CardTitle><p className="text-xs text-muted-foreground">Each point joins scores for the same dataset item. Points below the diagonal are lower for the candidate.</p></CardHeader>
          <CardContent className="pt-3">
            {pairedItems.length ? <><div className="h-64" role="img" aria-label={`Paired scatter plot of ${pairedItems.length} matched items for ${primaryMetric?.name ?? 'selected metric'}. Scores below the equality diagonal are lower candidate scores.`}><ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ top: 8, right: 18, bottom: 16, left: 8 }}><CartesianGrid strokeDasharray="3 4" stroke="#a9ad99" /><XAxis type="number" dataKey="baseline" name="Baseline" domain={scoreDomain} tickFormatter={(value: number) => value.toFixed(2)} label={{ value: 'Baseline quality', position: 'insideBottom', offset: -8 }} /><YAxis type="number" dataKey="candidate" name="Candidate" domain={scoreDomain} tickFormatter={(value: number) => value.toFixed(2)} label={{ value: 'Candidate quality', angle: -90, position: 'insideLeft' }} /><ZAxis range={[28, 28]} /><ReferenceLine segment={[{ x: scoreDomain[0], y: scoreDomain[0] }, { x: scoreDomain[1], y: scoreDomain[1] }]} stroke="#192d24" strokeDasharray="5 4" /><Tooltip formatter={(value: unknown, name: unknown) => [`${Number(value).toFixed(3)}`, String(name)]} /><Scatter data={pairedItems} fill="#286345" isAnimationActive={false} /></ScatterChart></ResponsiveContainer></div><p className="mt-2 text-xs text-muted-foreground">Matched item scores: {pairedItems.length} of {primaryMetric?.sample_count ?? pairedItems.length}. If fewer pairs are visible than the aggregate sample count, item-score details are incomplete in the API response.</p></> : <div className="grid min-h-56 place-items-center text-center text-sm text-muted-foreground"><div><p>Paired item scores are unavailable</p><p className="mt-1 text-xs">The aggregate report remains available; no item values are estimated for this chart.</p></div></div>}
          </CardContent>
        </Card>
        <Card className="min-w-0 rounded-none shadow-none">
          <CardHeader className="border-b border-border py-2"><CardTitle className="font-display text-xl">Quality difference with 95% intervals</CardTitle><p className="text-xs text-muted-foreground">Candidate minus baseline; the dashed rule marks no difference.</p></CardHeader>
          <CardContent className="space-y-3 pt-3">{comparison.metrics.map((metric) => <div key={metric.name} className="grid grid-cols-[minmax(6rem,.8fr)_minmax(0,2fr)] items-center gap-3 border-b border-border pb-3"><div><p className="text-sm font-semibold">{metric.name}</p><p className="font-mono text-xs text-muted-foreground">Δ {metric.diff > 0 ? '+' : ''}{metric.diff.toFixed(3)}</p></div><div className="min-w-0"><p className="text-right font-mono text-xs">[{metric.ci_lower.toFixed(3)}, {metric.ci_upper.toFixed(3)}]</p><div className="relative mt-2 h-5" role="img" aria-label={`95 percent confidence interval for ${metric.name}: ${metric.ci_lower.toFixed(4)} to ${metric.ci_upper.toFixed(4)}, estimate ${metric.diff.toFixed(4)}, zero at center`}><div className="absolute inset-x-0 top-1/2 h-px bg-border" /><div className="absolute inset-y-0 left-1/2 border-l border-dashed border-muted-foreground/70" /><div className="absolute top-1/2 h-1 -translate-y-1/2 bg-regression" style={{ left: `${((metric.ci_lower + evidenceRange) / (2 * evidenceRange)) * 100}%`, width: `${((metric.ci_upper - metric.ci_lower) / (2 * evidenceRange)) * 100}%` }} /><div className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-background bg-regression" style={{ left: `${((metric.diff + evidenceRange) / (2 * evidenceRange)) * 100}%` }} /></div></div></div>)}</CardContent>
        </Card>
      </section>

      <Tabs defaultValue="metrics" className="space-y-4">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="metrics">Metrics ({comparison.metrics.length})</TabsTrigger>
          <TabsTrigger value="timeline">Regression Timeline</TabsTrigger>
          <TabsTrigger value="drilldown">Metric Drill-down</TabsTrigger>
          <TabsTrigger value="power">Power Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="metrics">
          <div className="grid gap-4">
            {comparison.metrics.map((metric) => (
              <Card key={metric.name} className="rounded-none shadow-none">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border py-2">
                  <CardTitle className="font-display text-base font-medium flex items-center gap-2">
                    {metric.name}
                    {metric.is_binary && <Badge variant="outline" className="text-xs">Binary</Badge>}
                    {!metric.is_binary && <Badge variant="outline" className="text-xs">Continuous</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-x-4 gap-y-3 pt-3 text-left sm:grid-cols-4 xl:grid-cols-8">
                    <div>
                      <div className="text-xs text-muted-foreground">Baseline</div>
                      <div className="font-display text-lg font-bold">{metric.baseline_value.toFixed(4)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Candidate</div>
                      <div className="font-display text-lg font-bold">{metric.candidate_value.toFixed(4)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Difference</div>
                      <div className="font-display text-lg font-bold" style={{ color: metric.decision === "REGRESSION" ? "hsl(var(--regression))" : metric.decision === "IMPROVEMENT" ? "hsl(var(--ok))" : "hsl(var(--foreground))" }}>
                        {metric.diff > 0 ? "+" : ""}{metric.diff.toFixed(4)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">95% CI</div>
                      <div className="font-mono text-xs">[{metric.ci_lower.toFixed(4)}, {metric.ci_upper.toFixed(4)}]</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Raw p</div>
                      <div className="font-mono text-sm">{metric.p_value.toFixed(6)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Adjusted p</div>
                      <div className="font-mono text-sm">{metric.adjusted_p_value.toFixed(6)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Paired cases</div>
                      <div className="font-mono text-sm">{metric.sample_count ?? "Unavailable"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Tolerance</div>
                      <div className="font-mono text-sm">{metric.tolerance === undefined ? "Unavailable" : metric.tolerance.toFixed(4)}</div>
                    </div>
                    <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-4 xl:col-span-8">
                      {metric.decision === "REGRESSION" ? <Badge variant="destructive" className="gap-1"><AlertTriangle className="size-3" aria-hidden="true" />REGRESSION</Badge>
                        : metric.decision === "IMPROVEMENT" ? <Badge variant="success" className="gap-1"><ArrowUp className="size-3" aria-hidden="true" />IMPROVEMENT</Badge>
                          : metric.decision === "PASS" ? <Badge variant="default" className="gap-1"><CheckCircle2 className="size-3" aria-hidden="true" />PASS</Badge>
                            : <Badge variant="warning" className="gap-1"><HelpCircle className="size-3" aria-hidden="true" />INCONCLUSIVE</Badge>}
                      {metric.practically_significant && (
                        <Badge variant="secondary">Practically Significant</Badge>
                      )}
                      <span className="text-xs text-muted-foreground">{metric.higher_is_better === undefined ? "Direction unavailable" : metric.higher_is_better ? "Higher is better" : "Lower is better"} · {metric.test_method ?? "Test unavailable"} · {metric.correction_method ?? "Correction unavailable"}</span>
                    </div>
                    {metric.details && <p className="col-span-2 text-xs text-muted-foreground font-mono sm:col-span-4 xl:col-span-8">{metric.details}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardHeader><CardTitle>Regression Timeline</CardTitle></CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparison.metrics.map(m => ({ name: m.name, diff: m.diff, baseline: m.baseline_value, candidate: m.candidate_value }))}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="baseline" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" name="Baseline" />
                    <Line type="monotone" dataKey="candidate" stroke="hsl(var(--primary))" name="Candidate" />
                    <Line type="monotone" dataKey="diff" stroke="hsl(var(--regression))" strokeWidth={2} name="Difference" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="drilldown">
          <div className="grid gap-4">
            {comparison.metrics.map((metric) => (
              <Card key={metric.name}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    {metric.name}
                    <Badge variant={metric.significant ? (metric.diff < 0 ? "destructive" : "success") : "outline"}>
                      {metric.significant ? (metric.diff < 0 ? "REGRESSION" : "IMPROVEMENT") : "No Change"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="text-xs text-muted-foreground">Baseline</div>
                      <div className="text-2xl font-bold">{metric.baseline_value.toFixed(4)}</div>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="text-xs text-muted-foreground">Candidate</div>
                      <div className="text-2xl font-bold">{metric.candidate_value.toFixed(4)}</div>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="text-xs text-muted-foreground">Diff</div>
                      <div className="text-2xl font-bold" style={{ color: metric.decision === "REGRESSION" ? "hsl(var(--regression))" : metric.decision === "IMPROVEMENT" ? "hsl(var(--ok))" : "hsl(var(--foreground))" }}>
                        {metric.diff > 0 ? "+" : ""}{metric.diff.toFixed(4)}
                      </div>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="text-xs text-muted-foreground">95% CI</div>
                      <div className="font-mono">[{metric.ci_lower.toFixed(4)}, {metric.ci_upper.toFixed(4)}]</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><span className="text-muted-foreground">p-value: </span><span className="font-mono">{metric.p_value.toFixed(6)}</span></div>
                    <div><span className="text-muted-foreground">Adj p-value: </span><span className="font-mono">{metric.adjusted_p_value.toFixed(6)}</span></div>
                    <div><span className="text-muted-foreground">Significant: </span>{metric.significant ? "Yes" : "No"}</div>
                    <div><span className="text-muted-foreground">Practically Significant: </span>{metric.practically_significant ? "Yes" : "No"}</div>
                  </div>
                  <div className="p-3 bg-muted/50 rounded-lg text-xs font-mono text-muted-foreground">{metric.details}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="power">
          <Card>
            <CardHeader><CardTitle>Power Analysis & Sample Size</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader><CardTitle className="text-sm">Target Power</CardTitle></CardHeader>
                  <CardContent><div className="text-3xl font-bold">80%</div></CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-sm">Alpha</CardTitle></CardHeader>
                  <CardContent><div className="text-3xl font-bold">0.05</div></CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-sm">Samples Needed</CardTitle></CardHeader>
                  <CardContent><div className="text-3xl font-bold">{comparison.samples_needed || "N/A"}</div></CardContent>
                </Card>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <h4 className="font-medium mb-2">Interpretation</h4>
                <p className="text-sm text-muted-foreground">
                  {comparison.samples_needed > 0 
                    ? `The comparison is INCONCLUSIVE. ${comparison.samples_needed} more samples are needed to achieve 80% power at α=0.05 to detect the observed effect size.`
                    : "The comparison has sufficient power to detect meaningful differences."}
                </p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <h4 className="font-medium mb-2">Effect Size Guidelines</h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div><span className="text-muted-foreground">Small (Cohen's d): </span>0.2</div>
                  <div><span className="text-muted-foreground">Medium: </span>0.5</div>
                  <div><span className="text-muted-foreground">Large: </span>0.8</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <section aria-labelledby="item-evidence-heading" className="border-t border-border pt-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><div><h2 id="item-evidence-heading" className="font-display text-xl font-bold">Item-level evidence</h2><p className="text-xs text-muted-foreground">Largest observed paired score changes, ordered by absolute difference.</p></div><span className="font-mono text-xs text-muted-foreground">Showing {Math.min(10, pairedItems.length)} of {pairedItems.length} matched items</span></div>
        {pairedItems.length ? <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[42rem] text-sm"><caption className="sr-only">Largest paired item score differences</caption><thead><tr className="border-y border-border text-left font-mono text-xs uppercase"><th className="p-2">Item</th><th className="p-2">Baseline</th><th className="p-2">Candidate</th><th className="p-2">Δ</th><th className="p-2">Input excerpt</th></tr></thead><tbody>{pairedItems.slice(0, 10).map((item) => <tr key={item.id} className="border-b border-border"><td className="p-2 font-mono">{item.id.slice(0, 12)}</td><td className="p-2 font-mono">{item.baseline.toFixed(3)}</td><td className="p-2 font-mono">{item.candidate.toFixed(3)}</td><td className={`p-2 font-mono font-semibold ${item.delta < 0 ? 'text-regression' : ''}`}>{item.delta > 0 ? '+' : ''}{item.delta.toFixed(3)}</td><td className="max-w-sm truncate p-2 text-muted-foreground" title={item.input}>{item.input || 'No input excerpt supplied'}</td></tr>)}</tbody></table></div> : <p className="mt-2 border border-dashed border-border p-4 text-sm text-muted-foreground">Item details are unavailable from the run APIs. The interface does not fabricate per-item values.</p>}
      </section>
    </div>
  );
}
