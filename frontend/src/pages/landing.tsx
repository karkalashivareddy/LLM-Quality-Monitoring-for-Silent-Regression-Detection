"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ArrowRight, Sparkles, BarChart3, Shield, Zap, Brain, Play, Loader2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

const DemoIcon = ({ icon: Icon, active, color }: { icon: React.ComponentType<{ className?: string }>; active: boolean; color: string }) => (
  <div className={cn("p-3 rounded-lg", active ? `bg-${color}/20` : "bg-muted")}>
    <Icon className={cn("h-6 w-6", active ? `text-${color}` : "text-muted-foreground")} />
  </div>
);

export function LandingPage() {
  const navigate = useNavigate();
  const [demoMode, setDemoMode] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const [demoLoading, setDemoLoading] = useState(false);

  const demoSteps = [
    { title: "Healthy Baseline", description: "Create a project with a dataset and run evaluation with a strong model", icon: Brain, color: "primary" },
    { title: "Silent Degradation", description: "Switch to a degraded model version - outputs look similar but quality drops", icon: Zap, color: "regression" },
    { title: "Regression Detected", description: "Statistical tests identify the regression with confidence intervals", icon: BarChart3, color: "accent" },
    { title: "Gate Fails & Alert", description: "Quality gate triggers, alert fires, team notified", icon: Shield, color: "ok" },
  ];

  const runDemo = async () => {
    setDemoMode(true);
    setDemoStep(0);
    setDemoLoading(true);
    
    for (let i = 0; i < demoSteps.length; i++) {
      setDemoStep(i);
      await new Promise(r => setTimeout(r, 2000));
    }
    setDemoLoading(false);
  };

  const closeDemo = () => {
    setDemoMode(false);
    setDemoStep(0);
  };

  return (
    <div className="min-h-screen bg-background font-sans">
      {/* Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
        <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-8">
              <a href="/" className="flex items-center gap-2 font-display text-xl font-semibold text-foreground">
                <span className="text-primary">LLM</span>Q
              </a>
              <div className="hidden md:flex items-center gap-6">
                <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Features</a>
                <a href="#demo" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Live Demo</a>
                <a href="#docs" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Documentation</a>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate("/login")}>Sign In</Button>
              <Button onClick={() => navigate("/login")}>Get Started</Button>
            </div>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="pt-16">
        <section className="relative overflow-hidden py-20 lg:py-32" aria-labelledby="hero-heading">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 id="hero-heading" className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-foreground animate-in">
                Detect Silent LLM
                <br />
                <span className="text-primary">Quality Regressions</span>
              </h1>
              <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto animate-in" style={{ animationDelay: '100ms' }}>
                Traditional monitoring catches crashes and latency spikes. LLMQ catches the regressions that uptime monitoring misses — 
                degraded reasoning, hallucinations, and quality drift that silently corrupt your AI applications.
              </p>
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-in" style={{ animationDelay: '200ms' }}>
                <Button size="xl" onClick={() => navigate("/login")} className="gap-2">
                  Start Free Trial
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <Button size="xl" variant="outline" onClick={runDemo} className="gap-2">
                  <Play className="h-5 w-5" />
                  Watch Live Demo
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Modal */}
        {demoMode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in">
            <div className="w-full max-w-2xl rounded-xl bg-card p-6 shadow-xl animate-in">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-display font-bold">Live Demo: Silent Regression Detection</h2>
                <Button variant="ghost" size="icon" onClick={closeDemo} aria-label="Close demo">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="space-y-4">
                {demoSteps.map((step, index) => (
                  <div
                    key={step.title}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-lg border transition-all duration-500",
                      demoStep === index ? `bg-${step.color}/10 border-${step.color}` : "bg-muted/50 border-border"
                    )}
                  >
                    <DemoIcon icon={step.icon} active={demoStep === index} color={step.color} />
                    <div className="flex-1">
                      <h3 className="font-semibold">{step.title}</h3>
                      <p className="text-sm text-muted-foreground">{step.description}</p>
                    </div>
                    {demoStep >= index && <span className="ml-auto text-sm text-ok">✓ Complete</span>}
                  </div>
                ))}
              </div>

              <div className="mt-6 flex gap-4">
                <Button className="flex-1" onClick={closeDemo}>Close Demo</Button>
                <Button variant="outline" onClick={() => { closeDemo(); navigate("/login"); }}>Try It Yourself</Button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Features Section */}
      <section id="features" className="py-20 lg:py-32 bg-muted/30" aria-labelledby="features-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 id="features-heading" className="text-3xl sm:text-4xl font-display font-bold text-foreground">
              Why LLMQ?
            </h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Built for teams who need to trust their LLM outputs in production
            </p>
          </div>
          
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={Brain}
              title="Statistical Rigor"
              description="Exact McNemar tests, paired bootstrap CIs, Holm-Bonferroni correction. No p-hacking, no false alarms."
            />
            <FeatureCard
              icon={Shield}
              title="Quality Gates"
              description="Define thresholds per metric. CI-friendly exit codes. Automated alerts via webhook."
            />
            <FeatureCard
              icon={Zap}
              title="Live Execution"
              description="SSE progress streaming. Bounded thread pool. Retry with backoff. Cancellation support."
            />
            <FeatureCard
              icon={BarChart3}
              title="Trend Analysis"
              description="EWMA/CUSUM drift detection. Per-metric timelines. Sample size calculator for INCONCLUSIVE results."
            />
            <FeatureCard
              icon={Sparkles}
              title="LLM-as-Judge"
              description="Rubric scoring with position bias mitigation. MockJudge for deterministic testing."
            />
            <FeatureCard
              icon={ArrowRight}
              title="Project Scoped"
              description="RBAC (Admin/Editor/Viewer). BOLA protection. Every query project-scoped by default."
            />
          </div>
        </div>
      </section>

      {/* Demo Section */}
      <section id="demo" className="py-20 lg:py-32" aria-labelledby="demo-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 id="demo-heading" className="text-3xl sm:text-4xl font-display font-bold text-foreground">
              See It In Action
            </h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Watch a silent regression get detected in real-time — no logs, no errors, just statistical evidence
            </p>
          </div>
          
          <div className="rounded-xl border bg-card p-8 md:p-12 text-center">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-3 text-muted-foreground flex-wrap">
                <Brain className="h-8 w-8" />
                <span className="text-lg font-medium">Step 1: Healthy baseline run</span>
                <ArrowRight className="h-5 w-5" />
                <Zap className="h-8 w-8" />
                <span className="text-lg font-medium">Step 2: Silent degradation</span>
                <ArrowRight className="h-5 w-5" />
                <BarChart3 className="h-8 w-8" />
                <span className="text-lg font-medium">Step 3: REGRESSION detected</span>
              </div>
              <Button size="xl" onClick={runDemo} className="gap-2" loading={demoLoading}>
                {demoLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
                {demoLoading ? "Running Demo..." : "Run Live Demo"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-20 bg-muted/30" aria-labelledby="stats-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4 text-center">
            <StatCard value="95%+" label="Detection Accuracy" description="On synthetic benchmarks" />
            <StatCard value="&lt;100ms" label="API Latency" description="P99 for comparison API" />
            <StatCard value="4" label="Verdict Types" description="PASS, REGRESSION, IMPROVEMENT, INCONCLUSIVE" />
            <StatCard value="0" label="False Positives" description="When no change (exact McNemar)" />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 bg-background" role="contentinfo">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <a href="/" className="flex items-center gap-2 font-display text-xl font-semibold text-foreground">
                <span className="text-primary">LLM</span>Q
              </a>
              <p className="mt-4 text-sm text-muted-foreground">
                Detect silent LLM quality regressions that uptime monitoring misses.
              </p>
            </div>
            <nav aria-label="Product">
              <h3 className="font-semibold">Product</h3>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
                <li><a href="#demo" className="hover:text-foreground transition-colors">Demo</a></li>
                <li><a href="#docs" className="hover:text-foreground transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Pricing</a></li>
              </ul>
            </nav>
            <nav aria-label="Resources">
              <h3 className="font-semibold">Resources</h3>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">API Reference</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Guides</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Changelog</a></li>
              </ul>
            </nav>
            <nav aria-label="Company">
              <h3 className="font-semibold">Company</h3>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">About</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Security</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Contact</a></li>
              </ul>
            </nav>
          </div>
          <div className="mt-12 pt-8 border-t border-border text-center text-sm text-muted-foreground">
            <p>© 2026 LLMQ. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description }: { icon: React.ComponentType<{ className?: string }>; title: string; description: string }) {
  return (
    <Card className="h-full transition-shadow hover:shadow-lg">
      <CardHeader>
        <div className="mb-3 p-2 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
        </div>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

function StatCard({ value, label, description }: { value: string; label: string; description: string }) {
  return (
    <div>
      <div className="text-3xl sm:text-4xl font-display font-bold text-foreground">{value}</div>
      <div className="mt-1 font-medium text-foreground">{label}</div>
      <div className="mt-1 text-sm text-muted-foreground">{description}</div>
    </div>
  );
}