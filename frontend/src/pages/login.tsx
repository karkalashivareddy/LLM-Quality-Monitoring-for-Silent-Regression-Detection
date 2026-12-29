"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/use-auth";
import { ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Copy, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { AtlasIllustration } from "@/components/atlas-illustration";
import { frontendShowcase } from "@/config/showcase";

const repoUrl = "https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection";

type LocalDemoAccess = { email: string; password: string; projectName: string };

function validDemoAccess(value: unknown): value is LocalDemoAccess {
  if (!value || typeof value !== "object") return false;
  const access = value as Record<string, unknown>;
  return typeof access.email === "string" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(access.email)
    && typeof access.password === "string" && access.password.length >= 16
    && typeof access.projectName === "string" && access.projectName.length > 0;
}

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
  const [demoAccess, setDemoAccess] = useState<LocalDemoAccess | null>(null);
  const [copyMessage, setCopyMessage] = useState("");

  useEffect(() => {
    if (frontendShowcase) return;
    if (!/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || typeof fetch !== "function") return;
    const controller = new AbortController();
    void fetch("/local-demo.json", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return;
        const value: unknown = await response.json();
        if (validDemoAccess(value)) setDemoAccess(value);
      })
      .catch(() => { /* Local demo provisioning is optional. */ });
    return () => controller.abort();
  }, []);

  const signIn = async (address: string, secret: string) => {
    if (submitting.current) return;

    submitting.current = true;
    setError(null);
    setLoading(true);
    try {
      await login(address, secret);
      navigate("/projects");
    } catch (reason: unknown) {
      setError(safeLoginMessage(reason));
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void signIn(email, password);
  };

  const copyDemoValue = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyMessage(`${label} copied`);
    } catch {
      setCopyMessage(`Could not copy ${label.toLowerCase()}; select the displayed value instead.`);
    }
  };

  return (
    <div className="atlas-login min-h-screen bg-background text-foreground">
      <header className="mx-auto flex min-h-[4.5rem] max-w-[76rem] items-center justify-between border-b border-border">
        <Link to="/" className="atlas-login__brand" aria-label="LLMQ home"><span className="atlas-public-header__compass" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M20 1.5 23.4 16.6 38.5 20 23.4 23.4 20 38.5 16.6 23.4 1.5 20 16.6 16.6Z" fill="#a9873f" stroke="#5f4a23" strokeWidth=".8"/><path d="M20 4v32M4 20h32M9 9l22 22M31 9 9 31" stroke="#705323" strokeWidth=".55"/><circle cx="20" cy="20" r="2" fill="#fff1cb" stroke="#5f4a23" strokeWidth=".7"/></svg></span><span>LLMQ</span></Link>
        <span className="atlas-login__header-rule" aria-hidden="true" />
        <Link to="/" className="atlas-login__back"><span aria-hidden="true">&#8592;</span> Back to overview</Link>
      </header>
      <main className="atlas-login__main">
        <div className="atlas-login__scene"><div className="atlas-login__water" aria-hidden="true" /><div className="atlas-login__door-light" aria-hidden="true" /><div className="atlas-login__telescope-light" aria-hidden="true" /><div className="atlas-login__scene-copy"><h1>Return to your <em>observatory.</em></h1><p>Sign in to continue your model quality analysis from the LLMQ Radar Atlas.</p></div></div>
        <section className="atlas-login__form" aria-labelledby="login-heading">
          <h2 id="login-heading" className="atlas-login__title">Sign in</h2>
          <p className="mt-3 max-w-[28rem] text-base leading-relaxed text-muted-foreground">Access your quality monitoring workspace. Accounts are created by an administrator.</p>
          {frontendShowcase ? (
            <div className="mt-5 space-y-3 text-base leading-relaxed text-muted-foreground">
              <p>This public site shows illustrative sample analysis. Sign-in is available with the local backend and MongoDB stack.</p>
              <p><Link to="/#evidence-field" className="font-semibold text-primary underline underline-offset-4">Explore the sample analysis</Link>.</p>
            </div>
          ) : (<>
          <form onSubmit={handleSubmit} className="mt-5" aria-label="Sign in" aria-busy={loading}>
            <div className="mt-1.5 space-y-1.5">
              <label htmlFor="email" className="text-sm font-semibold">Email address</label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(null);
                }}
                className="auth-input h-12 border-border bg-surface px-3.5 font-sans text-base placeholder:text-muted-foreground/80"
                required
                autoComplete="email"
                disabled={loading}
                aria-describedby={error ? "sign-in-error" : undefined}
              />
            </div>
            <div className="mt-4 space-y-1.5">
              <label htmlFor="password" className="text-sm font-semibold">Password</label>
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
                  className="auth-input h-12 border-border bg-surface px-3.5 pr-12 font-sans text-base placeholder:text-muted-foreground/80"
                  required
                  autoComplete="current-password"
                  disabled={loading}
                  aria-describedby={error ? "sign-in-error" : undefined}
                />
                <button type="button" className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground active:scale-95" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
                </button>
              </div>
            </div>
            <div className="atlas-login__feedback" aria-live="polite">
              {error && <div id="sign-in-error" className="atlas-login__error" role="alert">{error}</div>}
            </div>
            <div className="pt-1">
              <Button type="submit" className="h-12 w-full justify-center gap-2 font-sans text-base font-semibold active:scale-[0.99]" loading={loading}>
                Sign in <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </form>
          <div className="mt-5 border-t border-border pt-4">
            {demoAccess ? (
              <section aria-labelledby="local-demo-heading" className="space-y-3">
                <div>
                  <h3 id="local-demo-heading" className="font-display text-xl font-semibold">Explore the demo workspace</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Read-only access to {demoAccess.projectName}. The data comes from a deterministic local mock provider.</p>
                </div>
                <div className="grid gap-2 text-sm">
                  {([ ["Email", demoAccess.email], ["Password", demoAccess.password] ] as const).map(([label, value]) => (
                    <div key={label} className="flex min-w-0 items-center gap-2 border border-border bg-surface px-3 py-2">
                      <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
                      <code className="min-w-0 flex-1 break-all font-mono text-xs text-foreground">{value}</code>
                      <button type="button" className="grid size-9 shrink-0 place-items-center rounded-sm text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" aria-label={`Copy demo ${label.toLowerCase()}`} onClick={() => void copyDemoValue(value, label)}><Copy className="size-4" aria-hidden="true" /></button>
                    </div>
                  ))}
                </div>
                <p className="min-h-4 text-xs text-muted-foreground" role="status">{copyMessage}</p>
                <Button type="button" variant="outline" className="w-full justify-center gap-2" disabled={loading} onClick={() => void signIn(demoAccess.email, demoAccess.password)}>Sign in to demo <ArrowRight className="size-4" aria-hidden="true" /></Button>
              </section>
            ) : (
              <p className="text-sm text-muted-foreground">Want to inspect the method first? <Link to="/#evidence-field" className="font-semibold text-primary underline underline-offset-4">Explore the illustrative sample analysis</Link>.</p>
            )}
          </div>
          </>)}
          <p className="mt-5 flex items-center gap-2.5 text-sm font-medium text-muted-foreground"><ShieldCheck className="size-5 text-primary" aria-hidden="true" />{frontendShowcase ? "Illustrative public showcase" : "Secure workspace access"}</p>
        </section>
        <div className="atlas-login__old-art" aria-hidden="true">
          <div className="max-w-[38rem]">
            <AtlasIllustration scene="login" className="login-observatory-art" />
            <p className="editorial-kicker mt-3 text-muted-foreground">Plate 02 / secure signal channel</p>
          </div>
        </div>
      </main>
      <footer className="mx-auto flex max-w-[76rem] flex-wrap items-center justify-between gap-3 border-t border-border py-3 text-xs text-muted-foreground sm:text-sm">
        <span className="font-bold">LLMQ <span className="ml-4 border-l border-border pl-4 font-normal">LLM Quality Monitoring for Silent Regression Detection</span></span>
        <nav className="flex gap-4" aria-label="Footer"><span>Project owner · Karkala Shiva Reddy</span><a href={repoUrl} target="_blank" rel="noreferrer">GitHub ↗</a><Link to="/">Product</Link></nav>
      </footer>
    </div>
  );
}
