"use client";

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { AtlasIllustration } from "@/components/atlas-illustration";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("grid place-items-center gap-4 px-4 py-9 text-center sm:grid-cols-[minmax(12rem,20rem)_minmax(0,1fr)] sm:text-left", className)}>
      <AtlasIllustration scene="workspace" compact className="w-full max-w-[20rem]" />
      <div className="max-w-xl">
        <div className="mb-3 inline-flex items-center gap-2 text-xs text-muted-foreground"><Icon className="size-4 text-primary" aria-hidden="true" /><span className="editorial-kicker">Ready when you are</span></div>
        <h3 className="font-display text-xl font-semibold">{title}</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}
