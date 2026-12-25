import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import {
  Bell, Boxes, ChartNoAxesCombined, ChevronDown, CircleGauge,
  FlaskConical, FolderKanban, GitCompareArrows, Layers3, LogOut, Menu,
  MessageSquareText, ShieldCheck, SlidersHorizontal, X,
} from "lucide-react";
import { useAuth } from "@/contexts/use-auth";
import { useProject } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getWorkspaceHref } from "@/lib/navigation";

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
  const { data: project } = useProject(projectId ?? "");
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuWasOpenRef = useRef(false);
  const userInitial = (user?.name || user?.email || "U").slice(0, 1).toUpperCase();
  const projectBase = projectId ? `/projects/${projectId}` : "/projects";

  useEffect(() => {
    if (!mobileMenuOpen) {
      if (menuWasOpenRef.current) menuTriggerRef.current?.focus();
      menuWasOpenRef.current = false;
      return;
    }
    menuWasOpenRef.current = true;
    const sidebar = sidebarRef.current;
    const focusable = () => sidebar?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ) ?? [];
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = [...focusable()];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {mobileMenuOpen && (
        <button
          className="fixed inset-0 z-40 bg-[#102c20]/65 backdrop-blur-[2px] lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside
        ref={sidebarRef}
        role={mobileMenuOpen ? "dialog" : undefined}
        aria-modal={mobileMenuOpen ? true : undefined}
        aria-label={mobileMenuOpen ? "Workspace navigation" : "Main navigation"}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[11.5rem] flex-col border-r border-[#678171]/40 bg-[#102c20] text-[#f6f1e6] shadow-2xl shadow-black/20 transition-transform duration-200 ease-out motion-reduce:transition-none",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div className="flex min-h-[6.8rem] items-start justify-between border-b border-[#678171]/40 px-5 py-5">
          <NavLink to="/projects" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3">
            <span className="leading-tight">
              <span className="block font-display text-3xl font-bold tracking-tight">LLMQ</span>
              <span className="mt-2 block max-w-36 font-mono text-[0.68rem] leading-[1.45] text-[#e0e5d7]">LLM Quality Monitoring for Silent Regression Detection</span>
            </span>
          </NavLink>
          <button
            className="rounded-sm p-2 text-[#e0e5d7] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="px-4 pt-5">
          <p className="editorial-kicker px-3 pb-2 text-[#c8d2bd]">Project</p>
          <NavLink to="/projects" onClick={() => setMobileMenuOpen(false)} className="flex items-center justify-between border border-[#90a18d]/65 bg-white/[0.04] px-3 py-2.5 hover:bg-white/10">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#fbf8ef]">{project?.name ?? (projectId ? "Loading project" : "All projects")}</p>
              <p className="text-xs text-[#c8d2bd]">{projectId ? "Project workspace" : "Workspace overview"}</p>
            </div>
            <ChevronDown className="ml-2 size-4 shrink-0 text-[#c8d2bd]" aria-hidden="true" />
          </NavLink>
        </div>

        <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Workspace">
          {sections.map(({ label, icon: Icon, path }) => {
            const target = getWorkspaceHref(projectId, path);
            const disabledForNoProject = !projectId && path !== "projects";

            return (
              <NavLink
                key={path}
                to={disabledForNoProject ? "/projects" : target}
                end={path === "overview" || path === "projects"}
                onClick={() => setMobileMenuOpen(false)}
                aria-disabled={disabledForNoProject || undefined}
                tabIndex={disabledForNoProject ? -1 : undefined}
                className={({ isActive }) => cn(
                  "group flex items-center gap-3 border-l-2 px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dce7d5]",
                  isActive && !disabledForNoProject
                    ? "border-[#b6cd82] bg-[#31593d] text-white"
                    : "border-transparent text-[#d6ddce] hover:bg-white/10 hover:text-white",
                  disabledForNoProject && "pointer-events-none cursor-not-allowed text-[#c8d2bd]",
                )}
              >
                <Icon className="size-[1.1rem] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#678171]/40 p-3">
          <div className="flex items-center gap-3 bg-white/[0.05] p-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#bacb9f]/50 bg-[#31593d] font-semibold text-white">
              {userInitial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user?.name || "Account"}</p>
              <p className="truncate text-xs text-[#c8d2bd]">{user?.email}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 text-[#d6ddce] hover:bg-white/10 hover:text-white"
              onClick={() => void logout()}
              aria-label="Log out"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-[11.5rem]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#a9ad99] bg-[#f6f1e6]/95 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={menuTriggerRef}
              className="rounded-sm p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="size-5" />
            </button>
            <div>
              <p className="editorial-kicker text-muted-foreground">LLM Quality Monitoring</p>
              <p className="truncate font-display text-lg font-bold text-foreground">{projectId ? project?.name ?? "Loading project" : "All projects"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavLink
              to={`${projectBase}/alerts`}
              className="relative grid size-10 place-items-center border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="View alerts"
            >
              <Bell className="size-[1.1rem]" />
            </NavLink>
            <span className="grid size-9 place-items-center rounded-full border border-primary/30 bg-primary text-sm font-semibold text-primary-foreground">
              {userInitial}
            </span>
          </div>
        </header>
        <div className="page-atmosphere min-h-[calc(100vh-4rem)] p-4 sm:p-5 xl:p-6">
          <div key={location.pathname} className="observatory-reveal"><Outlet /></div>
        </div>
      </main>
    </div>
  );
}
