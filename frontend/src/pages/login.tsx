"use client";

import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/use-auth";
import { ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { RadarAtlasFigure } from "@/components/radar-atlas-figure";

const repoUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection";

function safeLoginMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Email or password is incorrect.";
    if (error.status === 429) return "Too many sign-in attempts. Please wait and try again.";
    if (error.status >= 500) return "Sign-in is temporarily unavailable. Please try again later.";
    return "Sign-in could not be completed. Check your details and try again.";
  }
  if (error instanceof TypeError) return "Unable to reach LLMQ. Check your connection and try again.";
  return "Sign-in could not be completed. Please try again.";
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const submitting = useRef(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;

    submitting.current = true;
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate("/projects");
    } catch (reason: unknown) {
      setError(safeLoginMessage(reason));
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 text-foreground sm:px-7 lg:px-12">
      <div data-testid="login-reference-frame" aria-hidden="true" className="pointer-events-none fixed inset-[6px] z-10 border border-foreground/70" />
      <header className="mx-auto flex min-h-24 max-w-[100rem] items-center justify-between border-b border-border">
        <Link to="/" className="flex items-center gap-5">
          <span className="font-display text-4xl font-bold tracking-tight sm:text-5xl">LLMQ</span>
          <span className="hidden border-l border-muted-foreground/60 pl-5 font-display text-sm leading-tight sm:block lg:text-base">LLM Quality Monitoring<br />for Silent Regression Detection</span>
        </Link>
        <Link to="/" className="font-display text-lg font-bold hover:text-primary">← <span className="hidden sm:inline">Back to product</span><span className="sm:hidden">Back</span></Link>
      </header>
      <main className="mx-auto grid min-h-[calc(100vh-10.5rem)] max-w-[100rem] content-start items-start gap-8 py-8 lg:grid-cols-[0.84fr_1.16fr] lg:items-center lg:gap-12 lg:py-7">
        <section className="mx-auto w-full max-w-[42rem] lg:mx-0 xl:translate-y-3" aria-labelledby="login-heading">
          <p className="editorial-kicker mb-5 inline-block bg-[#d8dfc7] px-3 py-2 text-primary xl:relative xl:-top-6">Radar Atlas / Hybrid preview</p>
          <h1 id="login-heading" className="font-display text-5xl font-bold leading-[1.02] tracking-[-0.035em] sm:text-6xl xl:text-[4rem] 2xl:text-[5rem]">Sign in to LLMQ</h1>
          <p className="mt-4 font-display text-xl sm:text-2xl xl:text-3xl">Access your quality monitoring workspace.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-5 xl:mt-12 xl:space-y-8" aria-label="Sign in" aria-busy={loading}>
            {error && (
              <div id="sign-in-error" className="border border-destructive bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                {error}
              </div>
            )}
            <div className="space-y-2 xl:space-y-3">
              <label htmlFor="email" className="font-display text-xl font-bold xl:text-2xl">Email address</label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                }}
                className="h-14 border-foreground bg-surface px-4 font-mono text-base placeholder:text-muted-foreground/80 xl:h-16"
                required
                autoComplete="email"
                disabled={loading}
                aria-describedby={error ? "sign-in-error" : undefined}
              />
            </div>
            <div className="space-y-2 xl:space-y-3">
              <label htmlFor="password" className="font-display text-xl font-bold xl:text-2xl">Password</label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError(null);
                  }}
                  className="h-14 border-foreground bg-surface px-4 pr-12 font-mono text-base placeholder:text-muted-foreground/80 xl:h-16"
                  required
                  autoComplete="current-password"
                  disabled={loading}
                  aria-describedby={error ? "sign-in-error" : undefined}
                />
                <button type="button" className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground hover:text-foreground" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
                </button>
              </div>
            </div>
            <div className="xl:pt-2">
              <Button type="submit" className="h-16 w-full justify-center gap-3 font-display text-2xl font-bold xl:h-18 xl:text-3xl" loading={loading}>
                Sign in <ArrowRight className="size-5" aria-hidden="true" />
              </Button>
            </div>
          </form>
          <p className="mt-6 flex items-center gap-3 font-display text-xl font-bold xl:mt-8 xl:text-2xl"><ShieldCheck className="size-8 text-primary" aria-hidden="true" />Secure workspace access</p>
        </section>
        <div className="hidden border-l border-border pl-5 lg:block">
          <div className="max-w-[54rem]">
            <RadarAtlasFigure figureNumber="02" caption="Signal instrument" layout="portrait" className="max-w-[56rem]" />
          </div>
        </div>
      </main>
      <footer className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-3 border-t border-border py-4 font-display text-sm">
        <span className="font-bold">LLMQ <span className="ml-4 border-l border-border pl-4 font-normal">LLM Quality Monitoring for Silent Regression Detection</span></span>
        <nav className="flex gap-4" aria-label="Footer"><span>Project owner · Karkala Shiva Reddy</span><a href={repoUrl} target="_blank" rel="noreferrer">GitHub ↗</a><Link to="/">Product</Link></nav>
      </footer>
    </div>
  );
}
