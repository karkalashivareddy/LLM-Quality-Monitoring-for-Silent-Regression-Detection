"use client";

import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { useComparison, useComparisons } from "@/api/hooks";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2, ArrowUp, AlertTriangle, CheckCircle2, HelpCircle, Minus } from "lucide-react";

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

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!comparison) return null;
  const evidenceRange = Math.max(0.01, ...comparison.metrics.flatMap((metric) => [
    Math.abs(metric.ci_lower), Math.abs(metric.ci_upper), Math.abs(metric.diff),
  ])) * 1.15;

  const getVerdictIcon = (verdict: string) => {
    switch (verdict) {
      case "REGRESSION": return <AlertTriangle className="h-5 w-5 text-regression" />;
      case "IMPROVEMENT": return <ArrowUp className="h-5 w-5 text-accent" />;
      case "PASS": return <CheckCircle2 className="h-5 w-5 text-ok" />;
      case "INCONCLUSIVE": return <HelpCircle className="h-5 w-5 text-inconclusive" />;
      default: return <Minus className="h-5 w-5 text-muted-foreground" />;
    }
  };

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Comparison {comparisonId}</h1>
          <p className="text-muted-foreground">Baseline: {comparison.baseline_run_id.slice(0,8)}... vs Candidate: {comparison.candidate_run_id.slice(0,8)}...</p>
        </div>
        <div className="flex items-center gap-4">
          {getVerdictBadge(comparison.verdict)}
        </div>
      </div>

      <div className="flex items-center gap-4 p-4 bg-card border border-border rounded-lg">
        <div className="text-4xl font-bold">{getVerdictIcon(comparison.verdict)}</div>
        <div>
          <div className="text-sm text-muted-foreground">Overall Verdict</div>
          <div className="text-2xl font-bold">{comparison.verdict}</div>
          <div className="text-sm text-muted-foreground">{comparison.summary}</div>
        </div>
        {comparison.samples_needed > 0 && (
          <div className="ml-auto p-4 bg-inconclusive/10 border border-inconclusive/20 rounded-lg">
            <div className="text-sm text-inconclusive font-medium">{comparison.samples_needed} more samples needed for target power</div>
          </div>
        )}
      </div>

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
              <Card key={metric.name}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    {metric.name}
                    {metric.is_binary && <Badge variant="outline" className="text-xs">Binary</Badge>}
                    {!metric.is_binary && <Badge variant="outline" className="text-xs">Continuous</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="text-xs text-muted-foreground">Baseline</div>
                      <div className="text-2xl font-bold">{metric.baseline_value.toFixed(4)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Candidate</div>
                      <div className="text-2xl font-bold">{metric.candidate_value.toFixed(4)}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs text-muted-foreground">Difference</div>
                      <div className="text-2xl font-bold" style={{ color: metric.decision === "REGRESSION" ? "hsl(var(--regression))" : metric.decision === "IMPROVEMENT" ? "hsl(var(--ok))" : "hsl(var(--foreground))" }}>
                        {metric.diff > 0 ? "+" : ""}{metric.diff.toFixed(4)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">p-value</div>
                      <div className="text-lg font-mono">{metric.p_value.toFixed(6)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Adj p-value</div>
                      <div className="text-lg font-mono">{metric.adjusted_p_value.toFixed(6)}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs text-muted-foreground">95% CI</div>
                      <div className="text-lg font-mono">[{metric.ci_lower.toFixed(4)}, {metric.ci_upper.toFixed(4)}]</div>
                      <div className="relative mx-auto mt-3 h-8 max-w-3xl" role="img" aria-label={`95 percent confidence interval for ${metric.name}: ${metric.ci_lower.toFixed(4)} to ${metric.ci_upper.toFixed(4)}, estimate ${metric.diff.toFixed(4)}, zero at center`}>
                        <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
                        <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-muted-foreground/70" />
                        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded bg-primary" style={{ left: `${((metric.ci_lower + evidenceRange) / (2 * evidenceRange)) * 100}%`, width: `${((metric.ci_upper - metric.ci_lower) / (2 * evidenceRange)) * 100}%` }} />
                        <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary" style={{ left: `${((metric.diff + evidenceRange) / (2 * evidenceRange)) * 100}%` }} />
                        <span className="absolute bottom-0 left-0 text-[0.65rem] text-muted-foreground">−{evidenceRange.toFixed(2)}</span>
                        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[0.65rem] text-muted-foreground">0</span>
                        <span className="absolute bottom-0 right-0 text-[0.65rem] text-muted-foreground">+{evidenceRange.toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center justify-center gap-2">
                      {metric.decision === "REGRESSION" ? <Badge variant="destructive" className="gap-1"><AlertTriangle className="size-3" aria-hidden="true" />REGRESSION</Badge>
                        : metric.decision === "IMPROVEMENT" ? <Badge variant="success" className="gap-1"><ArrowUp className="size-3" aria-hidden="true" />IMPROVEMENT</Badge>
                          : metric.decision === "PASS" ? <Badge variant="default" className="gap-1"><CheckCircle2 className="size-3" aria-hidden="true" />PASS</Badge>
                            : <Badge variant="warning" className="gap-1"><HelpCircle className="size-3" aria-hidden="true" />INCONCLUSIVE</Badge>}
                      {metric.practically_significant && (
                        <Badge variant="secondary">Practically Significant</Badge>
                      )}
                    </div>
                    <div className="col-span-2 grid grid-cols-2 gap-2 border-t border-border pt-3 text-left text-xs sm:grid-cols-4">
                      <div><span className="text-muted-foreground">Paired cases</span><div className="mt-1 font-mono font-semibold">{metric.sample_count ?? "Unavailable"}</div></div>
                      <div><span className="text-muted-foreground">Tolerance</span><div className="mt-1 font-mono font-semibold">{metric.tolerance === undefined ? "Unavailable" : metric.tolerance.toFixed(4)}</div></div>
                      <div><span className="text-muted-foreground">Direction</span><div className="mt-1 font-semibold">{metric.higher_is_better === undefined ? "Unavailable" : metric.higher_is_better ? "Higher is better" : "Lower is better"}</div></div>
                      <div><span className="text-muted-foreground">Test</span><div className="mt-1 font-semibold">{metric.test_method ?? "Unavailable"}</div></div>
                    </div>
                    <div className="col-span-2 text-xs text-muted-foreground font-mono">{metric.details}</div>
                  </div>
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
    </div>
  );
}
