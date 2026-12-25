import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, AlertTriangle, ArrowRight, BarChart3, Bell, Check, CircleHelp, Database, FlaskConical,
  Layers3, Menu, Play, ShieldCheck, X,
} from "lucide-react";
import { RadarAtlasFigure } from "@/components/radar-atlas-figure";
import { RegressionObservatory } from "@/components/regression-observatory";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { calculateObservatoryDemo } from "@/lib/observatory-demo";

const docsUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/blob/main/docs/API_CONTRACT.md";
const repoUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection";

const capabilities = [
  { icon: ShieldCheck, title: "Quality gates", description: "Turn statistical results into clear release decisions with tolerance thresholds and confidence control." },
  { icon: Bell, title: "Alerts", description: "Review paired estimates and confidence intervals when the evidence supports a regression." },
  { id: "architecture", icon: Layers3, title: "Architecture", description: "A modular pipeline for evaluation, statistical comparison and gated release, designed for reliable LLM quality monitoring." },
];

const workflow = [
  { label: "Dataset", icon: Database, copy: "Prepare a dataset with stable paired items." },
  { label: "Evaluate", icon: FlaskConical, copy: "Run baseline and candidate models." },
  { label: "Compare", icon: BarChart3, copy: "Apply paired tests (e.g., paired t, bootstrap) to estimate Δ and 95% CI." },
  { label: "Gate", icon: ShieldCheck, copy: "Apply quality gates (e.g., no regression) to decide release." },
];

export function LandingPage() {
  const [revision, setRevision] = useState(0);
  const [analysis, setAnalysis] = useState(calculateObservatoryDemo);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sampleOpen, setSampleOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const dialogReturnFocusRef = useRef<HTMLElement | null>(null);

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
    <Dialog open={sampleOpen} onOpenChange={setSampleOpen}>
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background">
        <nav className="mx-auto flex min-h-[4.25rem] max-w-[96rem] items-center justify-between gap-4 px-5" aria-label="Main navigation">
          <Link to="/" className="flex shrink-0 items-center gap-4">
            <span className="font-display text-3xl font-bold tracking-tight sm:text-4xl">LLMQ</span>
            <span className="hidden border-l border-muted-foreground/60 pl-4 font-display text-xs leading-tight sm:block md:text-sm">LLM Quality Monitoring for<br />Silent Regression Detection</span>
          </Link>
          <div className="ml-auto mr-2 hidden items-center gap-6 lg:flex xl:mr-4">
            <a href="#method" className="font-display text-base hover:text-primary">Product</a>
            <a href="#sample-analysis" onClick={(event) => { dialogReturnFocusRef.current = event.currentTarget; setSampleOpen(true); }} className="font-display text-base hover:text-primary">Statistics</a>
            <a href="#architecture" className="font-display text-base hover:text-primary">Architecture</a>
            <a href={repoUrl} target="_blank" rel="noreferrer" className="font-display text-base hover:text-primary">GitHub ↗</a>
          </div>
          <div className="flex items-center gap-2">
            <button ref={menuButtonRef} type="button" className="grid size-10 place-items-center border border-border lg:hidden" aria-expanded={menuOpen} aria-controls="landing-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
            <Link to="/login" className="hidden px-3 py-2 text-sm font-medium hover:bg-accent sm:inline-flex">Sign in</Link>
            <Link to="/login" className="inline-flex items-center gap-2 bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:px-4">Open workspace <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
        </nav>

        {menuOpen && <nav id="landing-menu" className="grid gap-1 border-t border-border px-4 py-3 lg:hidden" aria-label="Mobile navigation"><a onClick={() => setMenuOpen(false)} className="px-2 py-2" href="#method">Product</a><a onClick={() => { dialogReturnFocusRef.current = menuButtonRef.current; setMenuOpen(false); setSampleOpen(true); }} className="px-2 py-2" href="#sample-analysis">Statistics</a><a onClick={() => setMenuOpen(false)} className="px-2 py-2" href="#architecture">Architecture</a><a className="px-2 py-2" href={repoUrl} target="_blank" rel="noreferrer">GitHub</a><Link className="px-2 py-2" to="/login">Sign in</Link></nav>}
      </header>

      <main>
        <section className="landing-hero mx-auto grid max-w-[96rem] items-center gap-1 px-5 pb-2.5 pt-6 lg:-mb-0.5 lg:pb-0 lg:grid-cols-[0.46fr_0.54fr] lg:gap-0 xl:grid-cols-[0.46fr_0.54fr]" aria-labelledby="hero-heading">
          <div className="relative z-10 max-w-[48rem] lg:-translate-y-2.5">
            <p className="editorial-kicker mb-4 inline-flex bg-[#d8dfc7] px-2 py-1.5 text-primary">Radar Atlas / Hybrid preview</p>
            <h1 id="hero-heading" className="text-balance font-display text-[2.65rem] font-bold leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-[3.5rem] xl:text-[4.5rem]">
              Catch silent<br className="hidden sm:block" /> quality regressions
            </h1>
            <p className="mt-10 max-w-lg font-display text-lg leading-[1.35] sm:text-2xl">
              Compare model outputs with paired statistical tests and release gates.
            </p>
            <div className="mt-11 flex flex-wrap items-center gap-3">
              <Link to="/login" className="inline-flex h-12 items-center gap-3 bg-primary px-7 font-display text-base font-bold text-primary-foreground hover:bg-primary/90 xl:h-[3.75rem] xl:px-16 xl:text-2xl">Explore dashboard <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <a id="sample-analysis" href="#sample-analysis" onClick={(event) => { dialogReturnFocusRef.current = event.currentTarget; setSampleOpen(true); }} className="inline-flex h-12 items-center gap-2 border border-border px-5 text-sm font-medium hover:bg-accent"><Play className="size-4" aria-hidden="true" /> Inspect sample</a>
            </div>
          </div>
          <RadarAtlasFigure className="xl:-ml-16 xl:w-[calc(100%+4rem)]" />
        </section>

        <section id="method" className="mx-auto max-w-[96rem] scroll-mt-24 px-5 py-9 lg:pb-6 lg:pt-9" aria-labelledby="method-heading">
          <h2 id="method-heading" className="editorial-kicker border-t border-border pt-3">Evaluation workflow</h2>
          <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:min-h-[6.5rem] lg:grid-cols-4">
              {workflow.map(({ label, icon: Icon, copy }, index) => (
                <li key={label} className="flex items-start gap-3 border-r border-border pr-4 last:border-0">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#d8dfc7] font-mono text-sm font-bold">{String(index + 1).padStart(2, "0")}</span>
                  <div className="min-w-0"><h3 className="font-display text-2xl font-bold">{label}</h3><p className="mt-2 flex max-w-[15rem] gap-2 text-base leading-snug text-muted-foreground"><Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />{copy}</p></div>
                  {index < workflow.length - 1 && <ArrowRight className="ml-auto mt-2 hidden size-5 shrink-0 text-primary/70 lg:block" aria-hidden="true" />}
                </li>
              ))}
          </ol>
        </section>

        <section id="capabilities" className="border-y border-border bg-surface/50" aria-label="Quality review capabilities">
          <div className="mx-auto max-w-[96rem] px-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {capabilities.map(({ id, icon: Icon, title, description }, index) => (
                <article id={id} key={title} className="min-w-0 border-b border-border py-3 last:border-b-0 sm:border-r sm:pr-5 sm:last:border-r-0 lg:border-b-0 lg:py-2">
                  <p className="editorial-kicker text-sm text-primary">0{index + 1} / {title}</p>
                  <h3 className="mt-2 flex items-center gap-2 font-display text-xl font-bold lg:text-2xl"><Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />{title}</h3>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground lg:text-base">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

      </main>

      <footer className="border-t border-border bg-surface/50" role="contentinfo">
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link to="/" className="inline-flex items-center gap-2 font-display text-lg font-semibold"><Activity className="size-4 text-primary" aria-hidden="true" />LLMQ <span className="hidden border-l border-border pl-3 font-sans text-xs font-normal text-muted-foreground sm:inline">Paired evaluation and statistical evidence</span></Link>
            <span className="border-l border-border pl-3 text-muted-foreground">Project owner · Karkala Shiva Reddy</span>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-muted-foreground">
            <a href="#method" className="transition-colors hover:text-foreground">Method</a>
            <a href="#capabilities" className="transition-colors hover:text-foreground">Capabilities</a>
            <a href="#sample-analysis" onClick={(event) => { dialogReturnFocusRef.current = event.currentTarget; setSampleOpen(true); }} className="transition-colors hover:text-foreground">Sample analysis</a>
            <a href={docsUrl} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">API contract</a>
            <a href={repoUrl} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">GitHub ↗</a>
            <Link to="/login" className="transition-colors hover:text-foreground">Sign in</Link>
          </nav>
        </div>
      </footer>
        <DialogContent id="sample-analysis-dialog" onCloseAutoFocus={(event) => {
          const target = dialogReturnFocusRef.current;
          if (target) {
            event.preventDefault();
            dialogReturnFocusRef.current = null;
            target.focus();
          }
        }} className="max-h-[90vh] w-[calc(100vw-2rem)] max-w-[min(64rem,calc(100vw-2rem))] overflow-y-auto text-foreground sm:p-6">
          <DialogHeader className="pr-8">
            <p className="editorial-kicker text-primary">Synthetic, deterministic example</p>
            <DialogTitle className="font-display text-2xl">Paired sample analysis</DialogTitle>
            <DialogDescription>This fixed sample reruns paired continuous-metric calculations. No provider request or production alert is made.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => { setAnalysis(calculateObservatoryDemo()); setRevision((value) => value + 1); }}>Re-run sample calculation</Button>
          </div>
          <div className="grid min-w-0 gap-4 2xl:grid-cols-[1.2fr_0.8fr]">
            <div key={`analysis-${revision}`} className="min-w-0 border border-border bg-background p-4 sm:p-5" aria-live="polite">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center border border-primary/25 bg-primary/10">{verdictIcon}</span>
                <div>
                  <p className="text-xs text-muted-foreground">Illustrative sample result</p>
                  <h3 className="mt-1 font-display text-lg font-semibold">{analysis.verdict}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{verdictCopy}</p>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
                <div><dt className="text-xs text-muted-foreground">Paired cases</dt><dd className="mt-1 font-mono text-lg font-semibold">n = {analysis.sampleSize}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Mean difference</dt><dd className="mt-1 font-mono text-lg font-semibold">{analysis.meanDifference.toFixed(3)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">95% paired CI</dt><dd className="mt-1 font-mono text-sm font-semibold">[{analysis.ciLower.toFixed(3)}, {analysis.ciUpper.toFixed(3)}]</dd></div>
                <div><dt className="text-xs text-muted-foreground">Sign-flip p-value</dt><dd className="mt-1 font-mono text-lg font-semibold">{analysis.pValue.toFixed(5)}</dd></div>
              </dl>
            </div>
            <div className="min-w-0 border border-border bg-background p-2 sm:p-3">
              <RegressionObservatory analysis={analysis} revision={revision} />
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">One fixed illustrative metric and one comparison are shown; there is no multiple-testing correction or power estimate. These values are not provider, workload or alert data. A real evaluation uses its own paired observations and policy.</p>
        </DialogContent>
    </div>
    </Dialog>
  );
}
