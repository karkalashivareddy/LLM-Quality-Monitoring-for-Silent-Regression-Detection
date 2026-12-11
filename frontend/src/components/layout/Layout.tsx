import { useState } from "react";
import { NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import {
  Activity, Bell, Boxes, ChartNoAxesCombined, ChevronDown, CircleGauge,
  FlaskConical, FolderKanban, GitCompareArrows, Layers3, Menu, MessageSquareText,
  ShieldCheck, SlidersHorizontal, X,
} from "lucide-react";
import { useAuth } from "@/contexts/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getPageTitle, getWorkspaceHref } from "@/lib/navigation";

const sections = [
  { label: "Overview", icon: CircleGauge, path: "overview" },
  { label: "Projects", icon: FolderKanban, path: "projects" },
  { label: "Evaluations", icon: FlaskConical, path: "runs" },
  { label: "Comparisons", icon: GitCompareArrows, path: "comparisons" },
  { label: "Datasets", icon: Layers3, path: "datasets" },
  { label: "Prompts", icon: MessageSquareText, path: "prompts" },
  { label: "Models", icon: Boxes, path: "models" },
  { label: "Quality Gates", icon: ShieldCheck, path: "gates" },
  { label: "Alerts", icon: Bell, path: "alerts" },
  { label: "Trends", icon: ChartNoAxesCombined, path: "trends" },
  { label: "Settings", icon: SlidersHorizontal, path: "settings" },
];

export function Layout() {
  const { user, logout } = useAuth();
  const { projectId } = useParams<{ projectId: string }>();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const title = getPageTitle(location.pathname);
  const userInitial = (user?.name || user?.email || "U").slice(0, 1).toUpperCase();
  const projectBase = projectId ? `/projects/${projectId}` : "/projects";

  return (
    <div className="min-h-screen bg-background text-foreground">
      {mobileMenuOpen && <button className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-[15.5rem] flex-col overflow-hidden bg-[#21164f] text-white shadow-2xl shadow-violet-950/15 transition-transform duration-300 lg:translate-x-0",
        mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
      )} aria-label="Main navigation">
        <div className="flex h-[5.25rem] items-center justify-between border-b border-white/10 px-6">
          <NavLink to="/projects" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-violet-400 to-fuchsia-600 shadow-lg shadow-violet-950/40"><Activity className="size-6" aria-hidden="true" /></span>
            <span className="leading-tight"><span className="block font-display text-[1.25rem] font-bold tracking-wide">LLMQ</span><span className="text-[0.68rem] text-violet-200/80">Quality Monitoring</span></span>
          </NavLink>
          <button className="rounded-lg p-2 text-violet-100 hover:bg-white/10 lg:hidden" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
        </div>

        <div className="px-4 pt-5">
          <p className="px-3 pb-2 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-violet-300/60">Workspace</p>
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5">
            <div className="min-w-0"><p className="truncate text-sm font-medium">{projectId ? "Selected project" : "All projects"}</p><p className="text-xs text-violet-200/60">{projectId ? "Project workspace" : "Workspace overview"}</p></div>
            <ChevronDown className="ml-2 size-4 shrink-0 text-violet-200/70" aria-hidden="true" />
          </div>
        </div>

        <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Workspace">
          {sections.map(({ label, icon: Icon, path }) => {
            const target = getWorkspaceHref(projectId, path);
            const disabledForNoProject = !projectId && path !== "projects" && path !== "overview";
            return <NavLink key={path} to={disabledForNoProject ? "/projects" : target} onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) => cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.86rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300",
                isActive && path !== "projects" ? "bg-gradient-to-r from-violet-600 to-violet-500 text-white shadow-md shadow-violet-950/30" :
                  isActive && path === "projects" && location.pathname === "/projects" ? "bg-gradient-to-r from-violet-600 to-violet-500 text-white shadow-md shadow-violet-950/30" : "text-violet-100/75 hover:bg-white/[0.08] hover:text-white",
                disabledForNoProject && "opacity-60",
              )}>
              <Icon className="size-[1.1rem] shrink-0" aria-hidden="true" /><span>{label}</span>
            </NavLink>;
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.06] p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-400 font-semibold text-white">{userInitial}</span>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{user?.name || "Account"}</p><p className="truncate text-xs text-violet-200/60">{user?.email}</p></div>
            <Button variant="ghost" size="sm" className="px-2 text-violet-100 hover:bg-white/10 hover:text-white" onClick={() => void logout()} aria-label="Log out">↗</Button>
          </div>
        </div>
        <div className="pointer-events-none absolute -bottom-20 -left-16 size-48 rounded-full bg-violet-600/25 blur-3xl" />
      </aside>

      <main className="min-h-screen lg:pl-[15.5rem]">
        <header className="sticky top-0 z-30 flex h-[4.5rem] items-center justify-between border-b border-violet-100/80 bg-white/85 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button className="rounded-lg p-2 text-violet-900 hover:bg-violet-50 lg:hidden" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation"><Menu className="size-5" /></button>
            <div><p className="text-[0.62rem] font-semibold uppercase tracking-[0.19em] text-violet-600">Quality engineering for generative AI</p><p className="truncate text-sm font-semibold text-slate-800">{title}</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavLink to={`${projectBase}/alerts`} className="relative grid size-10 place-items-center rounded-xl border border-violet-100 bg-white text-violet-800 shadow-sm hover:bg-violet-50" aria-label="View alerts"><Bell className="size-[1.1rem]" /></NavLink>
            <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-semibold text-white">{userInitial}</span>
          </div>
        </header>
        <div className="page-atmosphere min-h-[calc(100vh-4.5rem)] p-4 sm:p-6 xl:p-7"><Outlet /></div>
      </main>
    </div>
  );
}
