import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlertTriangle, ArrowRight, BarChart3, Check, CircleHelp, FlaskConical,
  GitCompareArrows, Layers3, LockKeyhole, Play, ShieldCheck,
} from "lucide-react";
import { RegressionObservatory } from "@/components/regression-observatory";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateObservatoryDemo } from "@/lib/observatory-demo";

const docsUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/blob/main/docs/API_CONTRACT.md";
const repoUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection";

const capabilities = [
  { icon: GitCompareArrows, title: "Paired comparisons", description: "Compare baseline and candidate results case by case so the analysis keeps each observation paired." },
  { icon: BarChart3, title: "Uncertainty in view", description: "Inspect paired confidence intervals, adjusted p-values, practical thresholds and sample-size guidance." },
  { icon: ShieldCheck, title: "Quality gate policies", description: "Set metric direction and tolerance, then review a verdict with the evidence behind it." },
  { icon: FlaskConical, title: "Repeatable evaluations", description: "Run controlled datasets with versioned prompts and model configurations." },
  { icon: Layers3, title: "Traceable inputs", description: "Keep dataset versions, prompt versions and evaluation results connected to a project." },
  { icon: LockKeyhole, title: "Project-scoped access", description: "Keep project data behind authenticated, role-aware API access." },
];

const workflow = [
  "Choose a baseline run",
  "Choose a candidate run",
  "Pair the same cases",
  "Estimate uncertainty",
  "Apply metric policy",
  "Review the evidence",
];

export function LandingPage() {
  const [analysis, setAnalysis] = useState(calculateObservatoryDemo);
  const [revision, setRevision] = useState(0);

  const rerunSample = () => {
    setAnalysis(calculateObservatoryDemo());
    setRevision((value) => value + 1);
  };

  const verdictCopy = {
    PASS: "The interval is contained within the configured tolerance for this sample.",
    REGRESSION: "The paired test and interval support a practically meaningful decline in this sample.",
    IMPROVEMENT: "The paired test and interval support a practically meaningful improvement in this sample.",
    INCONCLUSIVE: "The evidence does not resolve the change relative to the configured tolerance.",
  }[analysis.verdict];

  const verdictIcon = analysis.verdict === "REGRESSION"
    ? <AlertTriangle className="size-5 text-regression" aria-hidden="true" />
    : analysis.verdict === "INCONCLUSIVE"
      ? <CircleHelp className="size-5 text-inconclusive" aria-hidden="true" />
      : <Check className="size-5 text-ok" aria-hidden="true" />;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight" aria-label="LLMQ home">
            <span className="grid size-8 place-items-center rounded-lg border border-primary/30 bg-primary/10 text-primary"><Activity className="size-4" aria-hidden="true" /></span>
            LLMQ
          </Link>
          <div className="hidden items-center gap-7 md:flex">
            <a href="#method" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Method</a>
            <a href="#capabilities" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Capabilities</a>
            <a href="#sample-analysis" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Sample analysis</a>
            <a href={docsUrl} target="_blank" rel="noreferrer" className="text-sm text-muted-foreground transition-colors hover:text-foreground">API contract</a>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login" className="inline-flex h-9 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Sign in</Link>
            <Link to="/login" className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Open workspace</Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12 lg:px-8 lg:pb-24 lg:pt-20" aria-labelledby="hero-heading">
          <div className="max-w-xl">
            <p className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-primary"><span className="size-1.5 rounded-full bg-primary" /> Quality engineering for generative AI</p>
            <h1 id="hero-heading" className="text-balance font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Your AI changed.<br />Did its quality?
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Compare model and prompt versions with paired evaluation, statistical evidence and explainable quality gates.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/login" className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">Open workspace <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <a href="#sample-analysis" className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-input bg-background px-8 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"><Play className="size-4" aria-hidden="true" /> Inspect sample analysis</a>
            </div>
            <p className="mt-5 text-xs text-muted-foreground">The visualization uses fixed illustrative data. It is not connected to a model provider.</p>
          </div>
          <RegressionObservatory analysis={analysis} revision={revision} />
        </section>

        <section className="border-y border-border bg-surface/60" aria-labelledby="problem-heading">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-2 md:gap-12 lg:px-8 lg:py-16">
            <div>
              <h2 id="problem-heading" className="max-w-md font-display text-2xl font-semibold tracking-tight sm:text-3xl">Healthy infrastructure can still return weaker answers.</h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">Availability and latency tell you whether a service is responding. They do not tell you whether a model update changed answer quality on the cases that matter.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-sm font-semibold">Operational signals</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Uptime, errors and response time.</p>
              </div>
              <div className="rounded-lg border border-primary/30 bg-primary/[0.06] p-4">
                <p className="text-sm font-semibold text-foreground">Quality evidence</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Paired score changes, uncertainty and configured tolerance.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="method" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-20" aria-labelledby="method-heading">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <div>
              <p className="mb-3 text-sm font-medium text-primary">How comparison works</p>
              <h2 id="method-heading" className="font-display text-3xl font-semibold tracking-tight">Keep the cases paired. Make uncertainty visible.</h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">A comparison uses corresponding observations from baseline and candidate runs. Statistical evidence and practical tolerance both inform the quality-gate verdict.</p>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2">
              {workflow.map((step, index) => (
                <li key={step} className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
                  <span className="grid size-7 shrink-0 place-items-center rounded-md bg-secondary text-xs font-semibold text-secondary-foreground">{String(index + 1).padStart(2, "0")}</span>
                  <span className="pt-0.5 text-sm font-medium">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="capabilities" className="border-y border-border bg-surface/50" aria-labelledby="capabilities-heading">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="mb-9 max-w-2xl">
              <h2 id="capabilities-heading" className="font-display text-3xl font-semibold tracking-tight">Quality review with its evidence attached.</h2>
              <p className="mt-3 text-muted-foreground">Follow a result from evaluation inputs through comparison and policy outcome.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {capabilities.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="border-border bg-card shadow-none">
                  <CardHeader className="pb-3">
                    <span className="mb-1 grid size-9 place-items-center rounded-lg border border-primary/20 bg-primary/10 text-primary"><Icon className="size-4" aria-hidden="true" /></span>
                    <CardTitle className="text-base">{title}</CardTitle>
                  </CardHeader>
                  <CardContent><p className="text-sm leading-relaxed text-muted-foreground">{description}</p></CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="sample-analysis" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-20" aria-labelledby="sample-heading">
          <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 text-sm font-medium text-primary">Deterministic sample</p>
              <h2 id="sample-heading" className="font-display text-3xl font-semibold tracking-tight">Read the comparison, not just the verdict.</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">This fixed sample runs the same paired continuous-metric calculations on every replay. No provider request or production alert is made.</p>
            </div>
            <Button variant="outline" onClick={rerunSample}>Re-run sample calculation</Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <div key={`analysis-${revision}`} className="observatory-reveal rounded-xl border border-border bg-card p-5 sm:p-6" aria-live="polite">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-primary/25 bg-primary/10 text-primary">{verdictIcon}</span>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Illustrative sample result</p>
                  <h3 className="mt-1 text-lg font-semibold">{analysis.verdict}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{verdictCopy}</p>
                </div>
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5 sm:grid-cols-4">
                <div><dt className="text-xs text-muted-foreground">Paired cases</dt><dd className="mt-1 font-mono text-lg font-semibold">n = {analysis.sampleSize}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Mean difference</dt><dd className="mt-1 font-mono text-lg font-semibold">{analysis.meanDifference.toFixed(3)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">95% paired CI</dt><dd className="mt-1 font-mono text-sm font-semibold">[{analysis.ciLower.toFixed(3)}, {analysis.ciUpper.toFixed(3)}]</dd></div>
                <div><dt className="text-xs text-muted-foreground">Sign-flip p-value</dt><dd className="mt-1 font-mono text-lg font-semibold">{analysis.pValue.toFixed(5)}</dd></div>
              </dl>
            </div>

            <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <h3 className="text-sm font-semibold">Method and limits</h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span>Paired sign-flip test: {analysis.permutations.toLocaleString()} permutations, seed {analysis.seed}, two-sided α = 0.05.</span></li>
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span>Paired percentile bootstrap: {analysis.bootstrapResamples.toLocaleString()} resamples, same seed; interval is for candidate minus baseline.</span></li>
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span>Configured illustrative tolerance: ±{analysis.tolerance.toFixed(2)} score points; higher scores are better.</span></li>
              </ul>
              <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                Limits: one fixed illustrative metric and one comparison, so no multiple-testing correction or power estimate is shown. The sample does not represent a provider, production workload, or real alert. A real evaluation must use its own paired data and policy.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface/50" role="contentinfo">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_0.8fr_0.8fr] lg:px-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 font-display text-lg font-semibold"><Activity className="size-4 text-primary" aria-hidden="true" />LLMQ</Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Paired evaluation and statistical evidence for LLM quality changes.</p>
          </div>
          <nav aria-label="Product links">
            <h2 className="text-sm font-semibold">Product</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href="#method" className="transition-colors hover:text-foreground">Method</a></li>
              <li><a href="#capabilities" className="transition-colors hover:text-foreground">Capabilities</a></li>
              <li><a href="#sample-analysis" className="transition-colors hover:text-foreground">Sample analysis</a></li>
              <li><Link to="/login" className="transition-colors hover:text-foreground">Sign in</Link></li>
            </ul>
          </nav>
          <nav aria-label="Project documentation">
            <h2 className="text-sm font-semibold">Documentation</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href={docsUrl} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">API contract</a></li>
              <li><a href={repoUrl} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">Source repository</a></li>
            </ul>
          </nav>
        </div>
        <div className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">LLMQ · LLM quality monitoring</div>
      </footer>
    </div>
  );
}
