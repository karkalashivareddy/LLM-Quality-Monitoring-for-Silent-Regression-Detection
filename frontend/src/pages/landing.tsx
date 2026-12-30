import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, ArrowRight, Bell, Check, CircleHelp,
  Layers3, Menu, ShieldCheck, X,
} from "lucide-react";
import { RegressionObservatory } from "@/components/regression-observatory";
import { StatisticalInterval } from "@/components/statistical-interval";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { calculateObservatoryDemo } from "@/lib/observatory-demo";

const repoUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection";

const capabilities = [
  { icon: ShieldCheck, title: "Quality gates", description: "Turn statistical results into clear release decisions with tolerance thresholds and confidence control." },
  { icon: Bell, title: "Alerts", description: "Review paired estimates and confidence intervals when the evidence supports a regression." },
  { id: "architecture", icon: Layers3, title: "Architecture", description: "A modular pipeline for evaluation, statistical comparison and gated release, designed for reliable LLM quality monitoring." },
];

const stageDetails = [
  "Choose a stable dataset and two model configurations so every case can be compared by item ID.",
  "Evaluate the same cases for baseline and candidate. Keep run status and incomplete items visible.",
  "Estimate paired change with a confidence interval and corrected significance tests; report insufficient evidence explicitly.",
  "Apply the project’s configured tolerance and decision policy. A gate outcome describes that policy, not a release guarantee.",
];

const workflow = [
  { label: "Select models" },
  { label: "Run paired evaluation" },
  { label: "Quantify change" },
  { label: "Quality gate" },
];

export function LandingPage() {
  const [revision, setRevision] = useState(0);
  const [analysis, setAnalysis] = useState(calculateObservatoryDemo);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [selectedPair, setSelectedPair] = useState(0);
  const [methodReplay, setMethodReplay] = useState(0);
  const replayTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [ripple, setRipple] = useState(0);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [selectedObservation, setSelectedObservation] = useState<number | null>(null);
  const [motionPaused, setMotionPaused] = useState(false);
  const [sceneVisible, setSceneVisible] = useState(true);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const landscapeRef = useRef<HTMLElement>(null);
  const landscapeFrame = useRef<number | null>(null);
  const nextRippleId = useRef(0);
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

  useEffect(() => () => { if (landscapeFrame.current !== null) cancelAnimationFrame(landscapeFrame.current); }, []);
  useEffect(() => () => replayTimers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const scene = landscapeRef.current;
    if (!scene || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setSceneVisible(entry.isIntersecting && !document.hidden), { threshold: 0.05 });
    const updateVisibility = () => setSceneVisible(!document.hidden && scene.getBoundingClientRect().bottom > 0 && scene.getBoundingClientRect().top < innerHeight);
    observer.observe(scene);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", updateVisibility); };
  }, []);

  useEffect(() => {
    const updateHeader = () => setHeaderScrolled(window.scrollY > 20);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  useEffect(() => {
    if (!window.matchMedia("(max-width: 600px)").matches || !('IntersectionObserver' in window)) return;
    const stages = Array.from(document.querySelectorAll<HTMLElement>("#method .atlas-method-stage"));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const index = stages.indexOf(entry.target as HTMLElement);
          if (index >= 0) setActiveStage(index);
        }
      }
    }, { threshold: 0.55, rootMargin: "0px 0px -12% 0px" });
    stages.forEach((stage) => observer.observe(stage));
    return () => observer.disconnect();
  }, []);

  const moveLandscape = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = landscapeRef.current;
    if (!element) return;
    const bounds = element.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    if (landscapeFrame.current !== null) cancelAnimationFrame(landscapeFrame.current);
    landscapeFrame.current = requestAnimationFrame(() => {
      element.style.setProperty("--atlas-x", `${x * 8}px`);
      element.style.setProperty("--atlas-y", `${y * 5}px`);
      landscapeFrame.current = null;
    });
  };
  const resetLandscape = () => {
    if (landscapeFrame.current !== null) cancelAnimationFrame(landscapeFrame.current);
    landscapeFrame.current = null;
    landscapeRef.current?.style.setProperty("--atlas-x", "0px");
    landscapeRef.current?.style.setProperty("--atlas-y", "0px");
  };
  const observationIndices = [0, 7, 15, 23];
  const selectMethodStage = (index: number) => { replayTimers.current.forEach(clearTimeout); replayTimers.current = []; setActiveStage(index); };
  const replayMethod = () => {
    replayTimers.current.forEach(clearTimeout);
    replayTimers.current = [];
    setSelectedPair(0);
    setActiveStage(0);
    setMethodReplay((value) => value + 1);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    [1, 2, 3].forEach((stage) => replayTimers.current.push(setTimeout(() => setActiveStage(stage), stage * 850)));
  };
  const observation = selectedObservation === null ? null : analysis.observations[observationIndices[selectedObservation]];
  const addLakeRipple = (event: React.MouseEvent<HTMLButtonElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.detail === 0 ? 50 : Math.max(8, Math.min(92, ((event.clientX - bounds.left) / bounds.width) * 100));
    const y = event.detail === 0 ? 55 : Math.max(15, Math.min(85, ((event.clientY - bounds.top) / bounds.height) * 100));
    nextRippleId.current += 1;
    setRipple(nextRippleId.current);
    setRipples((items) => [...items.slice(-3), { id: nextRippleId.current, x, y }]);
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
    <Dialog open={sampleOpen} onOpenChange={setSampleOpen}>
    <div className="atlas-public-landing min-h-screen bg-background text-foreground">
      <header className="atlas-public-header border-b border-border bg-background" data-scrolled={headerScrolled}>
        <span className="atlas-public-header__botanical" aria-hidden="true" />
        <nav className="mx-auto flex min-h-[4.25rem] max-w-[80rem] items-center gap-4 px-5 sm:px-7" aria-label="Main navigation">
          <Link to="/" className="atlas-public-header__brand flex shrink-0 items-center gap-3" aria-label="LLMQ home">
            <span className="atlas-public-header__compass" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M20 1.5 23.4 16.6 38.5 20 23.4 23.4 20 38.5 16.6 23.4 1.5 20 16.6 16.6Z" fill="#a9873f" stroke="#5f4a23" strokeWidth=".8"/><path d="M20 4v32M4 20h32M9 9l22 22M31 9 9 31" stroke="#705323" strokeWidth=".55"/><circle cx="20" cy="20" r="2" fill="#fff1cb" stroke="#5f4a23" strokeWidth=".7"/></svg></span>
            <span className="font-display text-[1.9rem] font-bold tracking-tight sm:text-[2.15rem]">LLMQ</span>
          </Link>
          <span className="atlas-public-header__rule" aria-hidden="true" />
          <div className="atlas-public-header__links hidden items-center gap-5 lg:flex xl:gap-6">
            <a href="#method" className="nav-link text-sm font-medium">How it works</a>
            <a href="#evidence-field" className="nav-link text-sm font-medium">Evidence</a>
          </div>
          <div className="atlas-public-header__actions flex items-center gap-2">
            <button ref={menuButtonRef} type="button" className="grid size-10 place-items-center border border-border lg:hidden" aria-expanded={menuOpen} aria-controls="landing-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
            <Link to="/login" className="hidden h-10 items-center px-3 text-sm font-medium transition-colors hover:text-primary sm:inline-flex">Sign in</Link>
            <a href="#sample-analysis-dialog" onClick={(event) => { event.preventDefault(); dialogReturnFocusRef.current = event.currentTarget; setSampleOpen(true); }} className="atlas-public-header__cta inline-flex h-10 items-center gap-2 bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:px-4">Explore sample analysis <ArrowRight className="size-4" aria-hidden="true" /></a>
          </div>
        </nav>

        <nav id="landing-menu" className="border-t border-border px-4 lg:hidden" data-open={menuOpen} aria-label="Mobile navigation" aria-hidden={!menuOpen} inert={!menuOpen}><div className="grid gap-1"><a onClick={() => setMenuOpen(false)} className="px-2 py-2" href="#method">How it works</a><a onClick={() => setMenuOpen(false)} className="px-2 py-2" href="#evidence-field">Evidence</a><a onClick={() => setMenuOpen(false)} className="px-2 py-2" href="#architecture">Architecture</a><a className="px-2 py-2" href={repoUrl} target="_blank" rel="noreferrer">GitHub</a><Link className="px-2 py-2" to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link></div></nav>
      </header>

      <main>
        <section ref={landscapeRef} className="atlas-landscape" data-stage={activeStage} data-observation={selectedObservation ?? "overview"} data-running={sceneVisible && !motionPaused} aria-labelledby="hero-heading" onPointerMove={moveLandscape} onPointerLeave={resetLandscape}>
          <div className="atlas-landscape__art" aria-hidden="true" />
          <div className="atlas-landscape__water" aria-hidden="true">{ripples.map((item) => <span key={item.id} className="atlas-landscape__water-ripple" style={{ left: `${item.x}%`, top: `${item.y}%` }} onAnimationEnd={() => setRipples((items) => items.filter((r) => r.id !== item.id))} />)}</div>
          <button type="button" className="atlas-lake-control atlas-landscape__water-hit" aria-label="Ripple lake" onClick={addLakeRipple}><span aria-hidden="true" />Ripple lake</button><span className="sr-only" aria-live="polite">{ripple > 0 ? `Lake ripple ${ripple}` : ""}</span>
          <div className="atlas-landscape__light" aria-hidden="true" />
          <div className="atlas-landscape__instrument-shine" aria-hidden="true" />
          <div className="atlas-landscape__lens" aria-hidden="true"><span className="atlas-landscape__reticle" /></div>
          <span className="atlas-landscape__focus-knob" aria-hidden="true" />
          <span className="atlas-landscape__botanical" aria-hidden="true">
            <img className="atlas-landscape__botanical-leaves" src="/art/living-atlas-botanicals.webp" srcSet="/art/living-atlas-botanicals-mobile.webp 640w, /art/living-atlas-botanicals.webp 1312w" sizes="(max-width: 800px) 300px, 410px" width="1312" height="1199" alt="" />
            <img className="atlas-landscape__botanical-flowers" src="/art/living-atlas-botanicals.webp" srcSet="/art/living-atlas-botanicals-mobile.webp 640w, /art/living-atlas-botanicals.webp 1312w" sizes="(max-width: 800px) 300px, 410px" width="1312" height="1199" alt="" />
          </span>
          <button type="button" className="atlas-landscape__motion-control" aria-pressed={motionPaused} onClick={() => setMotionPaused((value) => !value)}>{motionPaused ? "Resume scene motion" : "Pause scene motion"}</button>
          <div className="atlas-landscape__content">
            <h1 id="hero-heading">Trace every shift in<br /><em>model quality.</em></h1>
            <span className="atlas-landscape__rule" aria-hidden="true" />
            <p>Compare the same cases across baseline and candidate models. Measure change and uncertainty before applying a configured quality gate.</p>
            <a href="#sample-analysis-dialog" onClick={(event) => { event.preventDefault(); dialogReturnFocusRef.current = event.currentTarget; setSampleOpen(true); }} className="atlas-landscape__cta">Explore sample analysis <ArrowRight aria-hidden="true" /></a>
          </div>
          <div className="atlas-landscape__trail" aria-label="Illustrative observation points"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="M20 93 C 190 80, 263 37, 420 60 S 697 16, 980 34" /></svg>{observationIndices.map((index, point) => <button key={index} type="button" className={`atlas-landscape__point atlas-landscape__point--${point}`} aria-label={`Observation ${point + 1}, ${analysis.observations[index].id}: baseline ${analysis.observations[index].baseline.toFixed(2)}, candidate ${analysis.observations[index].candidate.toFixed(2)}`} aria-pressed={selectedObservation === point} onClick={() => setSelectedObservation(point)}><span>{point + 1}</span></button>)}</div>
          <div className="atlas-evidence" aria-label="Deterministic sample evidence interval" aria-live="polite">
            <strong>{observation ? `Observation ${observation.id}` : "Evidence interval"}</strong><span>Illustrative paired sample · n={analysis.sampleSize} · Select a green point to inspect a case</span>
            {observation && <p className="atlas-evidence__case">Baseline {observation.baseline.toFixed(2)} · Candidate {observation.candidate.toFixed(2)} · Case difference {(observation.candidate - observation.baseline).toFixed(2)}</p>}
            <StatisticalInterval label="Sample candidate minus baseline" estimate={analysis.meanDifference} lower={analysis.ciLower} upper={analysis.ciUpper} tolerance={analysis.tolerance} unit="score" decision={analysis.verdict} />
            <small>Overall Δ {analysis.meanDifference.toFixed(3)} score · 95% paired interval [{analysis.ciLower.toFixed(3)}, {analysis.ciUpper.toFixed(3)}] · tolerance ±{analysis.tolerance.toFixed(3)}</small>
          </div>

        </section>

        <nav className="atlas-observation-nav" aria-label="Observation method stages">
          <span className="atlas-observation-nav__label">Observation route</span>
          <div className="atlas-observation-nav__stages">
            {workflow.map(({ label }, index) => <button key={label} type="button" aria-current={activeStage === index ? "step" : undefined} onClick={() => { selectMethodStage(index); document.querySelectorAll(".atlas-method-stage")[index]?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" }); }}><span>{String(index + 1).padStart(2, "0")}</span>{label}</button>)}
          </div>
        </nav>

        <section id="method" className="mx-auto max-w-[96rem] scroll-mt-24 px-5 py-9 lg:pb-6 lg:pt-9" aria-labelledby="method-heading">
          <div className="atlas-method-intro"><h2 id="method-heading">How it works</h2><p>A clear, evidence driven workflow to compare models, measure change and apply a quality policy.</p><button type="button" className="atlas-method-replay" onClick={replayMethod}>Replay workflow</button></div>
          <ol className="atlas-method-stages" data-replay={methodReplay} aria-label="Four stages of paired quality review" style={{ "--workflow-scale": activeStage / 3 } as React.CSSProperties}>
            {workflow.map(({ label }, index) => (
              <li key={label} className="atlas-method-stage" data-active={activeStage === index}>
                <button type="button" className="atlas-method-stage__heading" aria-pressed={activeStage === index} onClick={() => selectMethodStage(index)}>
                  <span>{index + 1}</span><strong>{label}</strong>
                </button>
                <div className="atlas-method-stage__plate">
                  {index === 0 && <div className="atlas-method-models"><p className="atlas-method-note">Fixed illustrative paired sample</p><div><span className="atlas-method-dot" /><span>Baseline</span><strong>{analysis.baselineMean.toFixed(3)}</strong></div><div><span className="atlas-method-dot atlas-method-dot--candidate" /><span>Candidate</span><strong>{analysis.candidateMean.toFixed(3)}</strong></div><small>Mean quality score across {analysis.sampleSize} matching cases</small></div>}
                  {index === 1 && <div className="atlas-method-pairs"><div><strong>Case</strong><strong>Baseline</strong><strong>Candidate</strong></div>{analysis.observations.slice(0, 3).map((item, pairIndex) => <button key={item.id} type="button" className="atlas-method-pair" data-selected={selectedPair === pairIndex} style={{ "--pair-index": pairIndex } as React.CSSProperties} aria-pressed={selectedPair === pairIndex} onClick={() => { selectMethodStage(1); setSelectedPair(pairIndex); }}><span>{item.id}</span><span>{item.baseline.toFixed(2)}</span><strong>{item.candidate.toFixed(2)}</strong></button>)}<small>Same item ID in both runs · first 3 of {analysis.sampleSize}</small></div>}
                  {index === 2 && <div className="atlas-method-estimate" data-verdict={analysis.verdict}><p className="atlas-method-note">Candidate minus baseline</p><StatisticalInterval label="Fixed paired sample difference" estimate={analysis.meanDifference} lower={analysis.ciLower} upper={analysis.ciUpper} tolerance={analysis.tolerance} unit="score" decision={analysis.verdict} /><strong>{analysis.meanDifference.toFixed(3)} <span>[{analysis.ciLower.toFixed(3)}, {analysis.ciUpper.toFixed(3)}]</span></strong><small>95% seeded paired bootstrap interval</small><p className="atlas-method-axis-note">Zero = no change · tolerance ±{analysis.tolerance.toFixed(3)} score</p></div>}
                  {index === 3 && <div className="atlas-method-decision" data-verdict={analysis.verdict}>{verdictIcon}<strong>{analysis.verdict}</strong><p>{verdictCopy}</p><small>Tolerance ±{analysis.tolerance.toFixed(3)} · illustrative result</small></div>}
                </div>
              </li>
            ))}
          </ol>
          <div className="atlas-stage-detail" role="status" aria-live="polite"><strong>{workflow[activeStage].label}</strong><span>{stageDetails[activeStage]}</span></div>
        </section>

        <section id="evidence-field" className="atlas-evidence-field" aria-labelledby="evidence-field-heading">
          <div className="atlas-evidence-field__heading"><div><p>Opening the evidence notebook</p><h2 id="evidence-field-heading">From paired cases to a decision.</h2><p className="atlas-evidence-field__copy">The same {analysis.sampleSize} cases evaluated twice. This fixed illustrative sample makes no live provider request.</p><button type="button" className="atlas-evidence-field__replay" onClick={() => setRevision((value) => value + 1)}>Replay evidence</button></div><img src="/art/living-atlas-caliper.webp" width="1536" height="1024" alt="" aria-hidden="true" loading="lazy" /></div>
          <div className="atlas-evidence-field__report">
            <div className="atlas-evidence-field__measure"><h3>Comparison settings</h3><div className="atlas-evidence-field__metric"><span>Metric</span><strong>Answer quality</strong></div><div className="atlas-evidence-field__metric"><span>Paired cases</span><strong>{analysis.sampleSize}</strong></div><div className="atlas-evidence-field__metric"><span>Direction</span><strong>Higher is better</strong></div><div className="atlas-evidence-field__metric"><span>Candidate − baseline</span><strong>{analysis.meanDifference.toFixed(3)} score</strong></div><div className="atlas-evidence-field__metric"><span>95% paired interval</span><strong>[{analysis.ciLower.toFixed(3)}, {analysis.ciUpper.toFixed(3)}]</strong></div><div className="atlas-evidence-field__metric"><span>Tolerance</span><strong>±{analysis.tolerance.toFixed(3)}</strong></div></div>
            <div className="atlas-evidence-field__chart"><RegressionObservatory key={revision} analysis={analysis} revision={revision} /></div>
            <div key={revision} className="atlas-evidence-field__decision" data-verdict={analysis.verdict}><h3>Policy result</h3><div>{verdictIcon}<strong>{analysis.verdict}</strong></div><p>{verdictCopy}</p><small>Fixed illustrative sample · n={analysis.sampleSize}</small><button type="button" onClick={(event) => { dialogReturnFocusRef.current = event.currentTarget; setSampleOpen(true); }}>Inspect the calculation <ArrowRight className="size-4" aria-hidden="true" /></button></div>
          </div>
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

      <footer className="atlas-landing-footer" role="contentinfo">
        <div className="atlas-landing-footer__landscape" aria-hidden="true" />
        <div className="atlas-landing-footer__leaves" aria-hidden="true" />
        <div className="atlas-landing-footer__flowers" aria-hidden="true" />
        <div className="atlas-landing-footer__inner">
          <div className="atlas-landing-footer__main">
            <div className="atlas-landing-footer__identity">
              <Link to="/" className="atlas-landing-footer__brand" aria-label="LLMQ home"><span className="atlas-public-header__compass" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M20 1.5 23.4 16.6 38.5 20 23.4 23.4 20 38.5 16.6 23.4 1.5 20 16.6 16.6Z" fill="#a9873f" stroke="#5f4a23" strokeWidth=".8"/><path d="M20 4v32M4 20h32M9 9l22 22M31 9 9 31" stroke="#705323" strokeWidth=".55"/><circle cx="20" cy="20" r="2" fill="#fff1cb" stroke="#5f4a23" strokeWidth=".7"/></svg></span><span>LLMQ</span></Link>
              <p>Paired evaluation. Clearer evidence.</p>
            </div>
            <nav aria-label="Footer navigation" className="atlas-landing-footer__links">
              <a href="#method">How it works</a>
              <a href="#evidence-field">Evidence &amp; sample analysis</a>
              <Link to="/login">Sign in</Link>
              <a href={repoUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub repository (opens in a new tab)">GitHub repository <span aria-hidden="true">&#8599;</span></a>
            </nav>
          </div>
          <div className="atlas-landing-footer__end"><span>LLMQ Radar Atlas</span><span>Illustrative sample data is labelled throughout.</span></div>
        </div>
      </footer>
        <DialogContent id="sample-analysis-dialog" onCloseAutoFocus={(event) => {
          const target = dialogReturnFocusRef.current;
          if (target) {
            event.preventDefault();
            dialogReturnFocusRef.current = null;
            target.focus();
          }
        }} className="max-h-[90vh] w-[calc(100vw-2rem)] max-w-[min(56rem,calc(100vw-2rem))] overflow-y-auto text-foreground sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <DialogHeader className="min-w-0 pr-8">
              <p className="editorial-kicker text-primary">Synthetic, deterministic example</p>
              <DialogTitle className="font-display text-2xl">Paired sample analysis</DialogTitle>
              <DialogDescription>This fixed sample reruns paired continuous-metric calculations. No provider request or production alert is made.</DialogDescription>
            </DialogHeader>
            <Button variant="outline" className="shrink-0" onClick={() => { setAnalysis(calculateObservatoryDemo()); setRevision((value) => value + 1); }}>Replay sample calculation</Button>
          </div>
          <div className="mt-4 grid min-w-0 gap-4">
            <div key={`analysis-${revision}`} className="min-w-0 border border-border bg-background p-4 sm:p-5" aria-live="polite">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center border border-primary/25 bg-primary/10">{verdictIcon}</span>
                <div>
                  <p className="text-xs text-muted-foreground">Illustrative sample result</p>
                  <h3 className="mt-1 font-display text-2xl font-semibold">{analysis.verdict}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{verdictCopy}</p>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
                <div><dt className="text-xs text-muted-foreground">Paired cases</dt><dd className="mt-1 font-mono text-lg font-semibold">n = {analysis.sampleSize}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Mean difference</dt><dd className="mt-1 font-mono text-lg font-semibold">{analysis.meanDifference.toFixed(3)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">95% paired CI</dt><dd className="mt-1 font-mono text-base font-semibold">[{analysis.ciLower.toFixed(3)}, {analysis.ciUpper.toFixed(3)}]</dd></div>
                <div><dt className="text-xs text-muted-foreground">Sign-flip p-value</dt><dd className="mt-1 font-mono text-lg font-semibold">{analysis.pValue.toFixed(5)}</dd></div>
              </dl>
              <div className="mt-5 border-t border-border pt-3"><StatisticalInterval label="Fixed paired sample difference and practical tolerance" estimate={analysis.meanDifference} lower={analysis.ciLower} upper={analysis.ciUpper} tolerance={analysis.tolerance} unit="score" decision={analysis.verdict} /></div>
            </div>
            <details className="min-w-0 border border-border bg-background">
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Explore score distributions and paired observations</summary>
              <RegressionObservatory analysis={analysis} revision={revision} />
            </details>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">One fixed illustrative metric and one comparison are shown; there is no multiple-testing correction or power estimate. These values are not provider, workload or alert data. A real evaluation uses its own paired observations and policy.</p>
        </DialogContent>
    </div>
    </Dialog>
  );
}
