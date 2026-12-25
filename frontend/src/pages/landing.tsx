import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlertTriangle, ArrowRight, BarChart3, Bell, Check, CircleHelp, Database, FlaskConical,
  Layers3, Menu, Play, ShieldCheck, X,
} from "lucide-react";
import { RadarAtlasFigure } from "@/components/radar-atlas-figure";
import { Button } from "@/components/ui/button";
import { calculateObservatoryDemo } from "@/lib/observatory-demo";

const docsUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/blob/main/docs/API_CONTRACT.md";
const repoUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection";

const capabilities = [
  { icon: ShieldCheck, title: "Quality gates", description: "Turn statistical results into clear release decisions with tolerance thresholds and confidence control." },
  { icon: Bell, title: "Alerts", description: "Get notified when a significant regression is detected, with its paired estimate and interval." },
  { icon: Layers3, title: "Architecture", description: "A modular pipeline for evaluation, statistical comparison and gated release." },
];

const workflow = [
  { label: "Dataset", icon: Database, copy: "Prepare a paired evaluation dataset." },
  { label: "Evaluate", icon: FlaskConical, copy: "Run baseline and candidate models." },
  { label: "Compare", icon: BarChart3, copy: "Estimate paired differences and uncertainty." },
  { label: "Gate", icon: ShieldCheck, copy: "Apply quality rules to guide release." },
];

export function LandingPage() {
  const [analysis, setAnalysis] = useState(calculateObservatoryDemo);
  const [revision, setRevision] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sampleOpen, setSampleOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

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
      <header className="border-b border-border bg-background">
        <nav className="mx-auto flex min-h-[3.5rem] max-w-[86rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <Link to="/" className="flex shrink-0 items-center gap-4">
            <span className="font-display text-3xl font-bold tracking-tight sm:text-4xl">LLMQ</span>
            <span className="hidden border-l border-muted-foreground/60 pl-4 font-display text-xs leading-tight sm:block md:text-sm">LLM Quality Monitoring for<br />Silent Regression Detection</span>
          </Link>
          <div className="hidden items-center gap-5 lg:flex">
            <a href="#method" className="font-display text-sm hover:text-primary">Product</a>
            <a href="#sample-analysis" onClick={() => setSampleOpen(true)} className="font-display text-sm hover:text-primary">Statistics</a>
            <a href="#capabilities" className="font-display text-sm hover:text-primary">Architecture</a>
            <a href={repoUrl} target="_blank" rel="noreferrer" className="font-display text-sm hover:text-primary">GitHub ↗</a>
          </div>
          <div className="flex items-center gap-2">
            <button ref={menuButtonRef} type="button" className="grid size-10 place-items-center border border-border lg:hidden" aria-expanded={menuOpen} aria-controls="landing-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
            <Link to="/login" className="hidden px-3 py-2 text-sm font-medium hover:bg-accent sm:inline-flex">Sign in</Link>
            <Link to="/login" className="inline-flex items-center gap-2 bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:px-4">Open workspace <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
        </nav>
        {menuOpen && <nav id="landing-menu" className="grid gap-1 border-t border-border px-4 py-3 lg:hidden" aria-label="Mobile navigation"><a onClick={() => setMenuOpen(false)} className="px-2 py-2" href="#method">Product</a><a onClick={() => { setMenuOpen(false); setSampleOpen(true); }} className="px-2 py-2" href="#sample-analysis">Statistics</a><a onClick={() => setMenuOpen(false)} className="px-2 py-2" href="#capabilities">Architecture</a><a className="px-2 py-2" href={repoUrl} target="_blank" rel="noreferrer">GitHub ↗</a><Link className="px-2 py-2" to="/login">Sign in</Link></nav>}
      </header>

      <main>
        <section className="mx-auto grid max-w-[82rem] items-start gap-1 px-4 pb-3 pt-5 sm:px-6 md:grid-cols-[0.92fr_1.08fr] md:gap-0 lg:px-8 lg:pb-4 lg:pt-6" aria-labelledby="hero-heading">
          <div className="relative z-10 max-w-[38rem]">
            <p className="editorial-kicker mb-4 inline-flex bg-[#d8dfc7] px-2 py-1.5 text-primary">Radar Atlas / Hybrid preview</p>
            <h1 id="hero-heading" className="text-balance font-display text-[2.65rem] font-bold leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-[3.65rem]">
              Catch silent<br className="hidden sm:block" /> quality regressions
            </h1>
            <p className="mt-4 max-w-lg font-display text-lg leading-[1.35] sm:text-xl">
              Compare model outputs with paired statistical tests and release gates.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link to="/login" className="inline-flex h-12 items-center gap-3 bg-primary px-7 font-display text-base font-bold text-primary-foreground hover:bg-primary/90">Explore dashboard <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <a href="#sample-analysis" onClick={() => setSampleOpen(true)} className="inline-flex h-12 items-center gap-2 border border-border px-5 text-sm font-medium hover:bg-accent"><Play className="size-4" aria-hidden="true" /> Inspect sample</a>
            </div>
            <p className="mt-3 max-w-md text-xs text-muted-foreground">Illustrative instrument artwork. Sample values below are synthetic and are not connected to a model provider.</p>
          </div>
          <RadarAtlasFigure />
        </section>

        <section id="method" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-5 sm:px-6 lg:px-8 lg:py-6" aria-labelledby="method-heading">
          <h2 id="method-heading" className="editorial-kicker border-t border-border pt-3">Evaluation workflow</h2>
          <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {workflow.map(({ label, icon: Icon, copy }, index) => (
                <li key={label} className="flex items-start gap-3 border-r border-border pr-4 last:border-0">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#d8dfc7] font-mono text-xs font-bold">{String(index + 1).padStart(2, "0")}</span>
                  <div><h3 className="font-display text-xl font-bold">{label}</h3><p className="mt-2 flex gap-2 text-sm leading-relaxed text-muted-foreground"><Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{copy}</p></div>
                </li>
              ))}
          </ol>
        </section>

        <section id="capabilities" className="border-y border-border bg-surface/50" aria-label="Quality review capabilities">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-4 sm:grid-cols-3">
              {capabilities.map(({ icon: Icon, title, description }, index) => (
                <article key={title} className="border-b border-border py-4 sm:border-b-0 sm:border-r sm:py-5 sm:pr-5 last:border-r-0">
                  <p className="editorial-kicker text-primary">0{index + 1} / {title}</p>
                  <h3 className="mt-2 flex items-center gap-2 font-display text-lg font-bold"><Icon className="size-4 text-primary" aria-hidden="true" />{title}</h3>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <details id="sample-analysis" open={sampleOpen} onToggle={(event) => setSampleOpen(event.currentTarget.open)} className="mx-auto max-w-7xl scroll-mt-24 border-y border-border px-4 sm:px-6 lg:px-8">
          <summary className="flex cursor-pointer list-none flex-col gap-1 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:flex-row md:items-center md:gap-4">
            <span className="editorial-kicker text-primary">Statistics / deterministic sample</span>
            <span className="font-display text-lg font-bold md:text-xl">Read the comparison, not just the verdict.</span>
            <span className="text-sm text-muted-foreground">Expand sample evidence</span>
          </summary>
          <section className="pb-8 pt-3" aria-labelledby="sample-heading">
          <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 text-sm font-medium text-primary">Deterministic sample</p>
              <h2 id="sample-heading" className="font-display text-3xl font-semibold tracking-tight">Deterministic sample analysis</h2>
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
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span>Paired sign-flip test: {analysis.permutations.toLocaleString()} permutations, seed {analysis.seed}, two-sided Î± = 0.05.</span></li>
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span>Paired percentile bootstrap: {analysis.bootstrapResamples.toLocaleString()} resamples, same seed; interval is for candidate minus baseline.</span></li>
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span>Configured illustrative tolerance: ±{analysis.tolerance.toFixed(2)} score points; higher scores are better.</span></li>
              </ul>
              <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                Limits: one fixed illustrative metric and one comparison, so no multiple-testing correction or power estimate is shown. The sample does not represent a provider, production workload, or real alert. A real evaluation must use its own paired data and policy.
              </p>
            </div>
          </div>
          </section>
        </details>
      </main>

      <footer className="border-t border-border bg-surface/50" role="contentinfo">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4 text-sm sm:px-6 lg:px-8">
          <Link to="/" className="inline-flex items-center gap-2 font-display text-lg font-semibold"><Activity className="size-4 text-primary" aria-hidden="true" />LLMQ <span className="hidden font-sans text-xs font-normal text-muted-foreground sm:inline">Paired evaluation and statistical evidence</span></Link>
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-muted-foreground">
            <a href="#method" className="transition-colors hover:text-foreground">Method</a>
            <a href="#capabilities" className="transition-colors hover:text-foreground">Capabilities</a>
            <a href="#sample-analysis" onClick={() => setSampleOpen(true)} className="transition-colors hover:text-foreground">Sample analysis</a>
            <a href={docsUrl} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">API contract</a>
            <a href={repoUrl} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">GitHub ↗</a>
            <Link to="/login" className="transition-colors hover:text-foreground">Sign in</Link>
          </nav>
        </div>
        <div className="border-t border-border px-4 py-2 text-xs text-muted-foreground sm:px-6 lg:px-8"><div className="mx-auto flex max-w-7xl justify-between gap-2"><span>Project owner · Karkala Shiva Reddy</span><span>LLMQ · LLM quality monitoring</span></div></div>
      </footer>
    </div>
  );
}

