"use client";

import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/use-auth";
import { ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { AtlasIllustration } from "@/components/atlas-illustration";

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
          <p className="mt-3 max-w-[28rem] text-base leading-relaxed text-muted-foreground">Access your quality monitoring workspace.</p>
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
          <p className="mt-5 flex items-center gap-2.5 text-sm font-medium text-muted-foreground"><ShieldCheck className="size-5 text-primary" aria-hidden="true" />Secure workspace access</p>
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
