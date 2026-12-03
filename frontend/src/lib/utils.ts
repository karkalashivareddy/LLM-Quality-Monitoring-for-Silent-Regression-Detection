import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number, decimals = 2): string {
  if (num >= 1000000) return (num / 1000000).toFixed(decimals) + "M";
  if (num >= 1000) return (num / 1000).toFixed(decimals) + "K";
  return num.toFixed(decimals);
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  const minutes = Math.floor(ms / 60000);
  const seconds = ((ms % 60000) / 1000).toFixed(0);
  return `${minutes}m ${seconds}s`;
}

export function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getVerdictColor(verdict: string): string {
  switch (verdict) {
    case "PASS": return "bg-ok/10 text-ok border-ok/20";
    case "REGRESSION": return "bg-regression/10 text-regression border-regression/20";
    case "IMPROVEMENT": return "bg-accent/10 text-accent border-accent/20";
    case "INCONCLUSIVE": return "bg-inconclusive/10 text-inconclusive border-inconclusive/20";
    default: return "bg-muted text-muted-foreground border-border";
  }
}

export function getVerdictIcon(verdict: string): string {
  switch (verdict) {
    case "PASS": return "check-circle-2";
    case "REGRESSION": return "alert-triangle";
    case "IMPROVEMENT": return "trending-up";
    case "INCONCLUSIVE": return "help-circle";
    default: return "circle";
  }
}