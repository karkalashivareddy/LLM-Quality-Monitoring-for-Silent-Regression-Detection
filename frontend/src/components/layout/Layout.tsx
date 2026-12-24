import { useState } from "react";
import { NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import {
  Activity, Bell, Boxes, ChartNoAxesCombined, ChevronDown, CircleGauge,
  FlaskConical, FolderKanban, GitCompareArrows, Layers3, LogOut, Menu,
  MessageSquareText, ShieldCheck, SlidersHorizontal, X,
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
      {mobileMenuOpen && (
        <button
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[15.5rem] flex-col border-r border-border bg-surface text-foreground shadow-2xl shadow-black/20 transition-transform duration-200 ease-out lg:translate-x-0",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
        aria-label="Main navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <NavLink to="/projects" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
              <Activity className="size-5" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-lg font-semibold tracking-tight">LLMQ</span>
              <span className="text-xs text-muted-foreground">Quality Monitoring</span>
            </span>
          </NavLink>
          <button
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="px-4 pt-5">
          <p className="px-3 pb-2 text-xs font-semibold text-muted-foreground">Workspace</p>
          <div className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{projectId ? "Selected project" : "All projects"}</p>
              <p className="text-xs text-muted-foreground">{projectId ? "Project workspace" : "Workspace overview"}</p>
            </div>
            <ChevronDown className="ml-2 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </div>
        </div>

        <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Workspace">
          {sections.map(({ label, icon: Icon, path }) => {
            const target = getWorkspaceHref(projectId, path);
            const disabledForNoProject = !projectId && path !== "projects" && path !== "overview";

            return (
              <NavLink
                key={path}
                to={disabledForNoProject ? "/projects" : target}
                end={path === "overview" || path === "projects"}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) => cn(
                  "group flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "border-primary bg-accent text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-accent/70 hover:text-foreground",
                  disabledForNoProject && "opacity-55",
                )}
              >
                <Icon className="size-[1.1rem] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-lg bg-background/60 p-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-primary/30 bg-primary/15 font-semibold text-primary">
              {userInitial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user?.name || "Account"}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 text-muted-foreground hover:text-foreground"
              onClick={() => void logout()}
              aria-label="Log out"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-[15.5rem]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="size-5" />
            </button>
            <div>
              <p className="text-xs text-muted-foreground">Quality engineering for generative AI</p>
              <p className="truncate text-sm font-semibold text-foreground">{title}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavLink
              to={`${projectBase}/alerts`}
              className="relative grid size-10 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="View alerts"
            >
              <Bell className="size-[1.1rem]" />
            </NavLink>
            <span className="grid size-9 place-items-center rounded-full border border-primary/30 bg-primary/15 text-sm font-semibold text-primary">
              {userInitial}
            </span>
          </div>
        </header>
        <div className="page-atmosphere min-h-[calc(100vh-4rem)] p-4 sm:p-6 xl:p-7">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
