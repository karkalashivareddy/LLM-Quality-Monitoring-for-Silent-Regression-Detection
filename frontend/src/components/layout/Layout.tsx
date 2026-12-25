import { useEffect, useRef, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle, ArrowLeft, Bell, Boxes, ChartNoAxesCombined, ChevronDown, CircleGauge,
  FlaskConical, FolderKanban, GitCompareArrows, Layers3, LogOut, Menu,
  MessageSquareText, RefreshCw, ShieldCheck, SlidersHorizontal, X,
} from "lucide-react";
import { useAuth } from "@/contexts/use-auth";
import { useProject, useProjects } from "@/api/hooks";
import { ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getWorkspaceHref, isWorkspaceRouteSegment } from "@/lib/navigation";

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
  const navigate = useNavigate();
  const reservedProjectSegment = isWorkspaceRouteSegment(projectId);
  const projectQuery = useProject(reservedProjectSegment ? "" : projectId ?? "");
  const projectsQuery = useProjects();
  const project = projectQuery.data?.id === projectId ? projectQuery.data : undefined;
  const projects = projectsQuery.data ?? [];
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuWasOpenRef = useRef(false);
  const userInitial = (user?.name || user?.email || "U").slice(0, 1).toUpperCase();
  const projectReady = !!projectId && !reservedProjectSegment && projectQuery.isSuccess && !!project;

  const selectProject = (nextProjectId: string) => {
    navigate(nextProjectId ? `/projects/${encodeURIComponent(nextProjectId)}` : "/projects");
    setMobileMenuOpen(false);
  };

  const scopeErrorStatus = projectQuery.error instanceof ApiError ? projectQuery.error.status : undefined;
  const scopeErrorTitle = scopeErrorStatus === 403
    ? "Project access denied"
    : scopeErrorStatus === 404
      ? "Project not found"
      : scopeErrorStatus === 401
        ? "Your session has expired"
        : "Project could not be loaded";
  const scopeErrorMessage = scopeErrorStatus === 403
    ? "This account does not have access to the requested project. Choose a project you can access."
    : scopeErrorStatus === 404
      ? "This project is no longer available. Return to your project list and choose another one."
      : scopeErrorStatus === 401
        ? "Sign in again to continue to this project."
        : "LLMQ could not confirm this project. Check your connection and retry.";

  useEffect(() => {
    if (!mobileMenuOpen) {
      if (menuWasOpenRef.current) menuTriggerRef.current?.focus();
      menuWasOpenRef.current = false;
      return;
    }
    menuWasOpenRef.current = true;
    const sidebar = sidebarRef.current;
    const focusable = () => sidebar?.querySelectorAll<HTMLElement>(
      'a[href]:not([aria-disabled="true"]), button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
          "fixed inset-y-0 left-0 z-50 flex w-[176px] flex-col border-r border-[#678171]/40 bg-[#102c20] text-[#f6f1e6] shadow-2xl shadow-black/20 transition-transform duration-200 ease-out motion-reduce:transition-none",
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
          <label className="relative block">
            <span className="sr-only">Select project</span>
            <select
              aria-label="Select project"
              title={projectReady ? project.name : "Choose a project workspace"}
              value={projectId && projectReady ? projectId : ""}
              onChange={(event) => selectProject(event.target.value)}
              className="w-full appearance-none border border-[#90a18d]/65 bg-[#173e2b] py-2.5 pl-3 pr-8 text-sm text-[#fbf8ef] outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#dce7d5]"
            >
              <option value="">All projects</option>
              {projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              {projectReady && !projects.some((item) => item.id === projectId) && <option value={project.id}>{project.name}</option>}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#c8d2bd]" aria-hidden="true" />
            <span className="mt-1 block text-xs text-[#c8d2bd]">{projectReady ? "Project workspace" : "Workspace overview"}</span>
          </label>
        </div>

        <nav className="mt-5 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Workspace">
          {sections.map(({ label, icon: Icon, path }) => {
            const target = getWorkspaceHref(projectId, path);
            const disabledForNoProject = !projectId && path !== "projects";
            const disabledForUnverifiedProject = !!projectId && !projectReady;
            const disabled = disabledForNoProject || disabledForUnverifiedProject;

            return (
              <NavLink
                key={path}
                to={disabled ? "/projects" : target}
                end={path === "overview" || path === "projects"}
                onClick={() => setMobileMenuOpen(false)}
                aria-disabled={disabled || undefined}
                tabIndex={disabled ? -1 : undefined}
                className={({ isActive }) => cn(
                  "group flex items-center gap-3 border-l-2 px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dce7d5]",
                  isActive && !disabled
                    ? "border-[#b6cd82] bg-[#31593d] text-white"
                    : "border-transparent text-[#d6ddce] hover:bg-white/10 hover:text-white",
                  disabled && "pointer-events-none cursor-not-allowed text-[#c8d2bd]",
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

      <main className="min-h-screen lg:pl-[176px]">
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
              <p className="truncate font-display text-lg font-bold text-foreground">{projectReady ? project.name : projectId ? (projectQuery.isPending || projectQuery.isFetching ? "Checking project access" : "Project unavailable") : "All projects"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {projectReady ? (
              <NavLink
                to={getWorkspaceHref(projectId, "alerts")}
                className="relative grid size-10 place-items-center border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="View alerts"
              >
                <Bell className="size-[1.1rem]" />
              </NavLink>
            ) : (
              <button
                type="button"
                disabled
                title="Select a project to view alerts"
                className="relative grid size-10 place-items-center border border-border bg-card text-muted-foreground opacity-60"
                aria-label="Alerts unavailable until a project is selected"
              >
                <Bell className="size-[1.1rem]" aria-hidden="true" />
              </button>
            )}
            <span className="grid size-9 place-items-center rounded-full border border-primary/30 bg-primary text-sm font-semibold text-primary-foreground">
              {userInitial}
            </span>
          </div>
        </header>
        <div className="page-atmosphere min-h-[calc(100vh-4rem)] p-4 sm:p-5 xl:p-6">
          {reservedProjectSegment ? (
            <Navigate to="/projects" replace />
          ) : projectId && (projectQuery.isPending || (!projectReady && projectQuery.isFetching)) ? (
            <div className="grid min-h-72 place-items-center" role="status" aria-live="polite">
              <div className="flex items-center gap-3 text-muted-foreground"><RefreshCw className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />Checking project access…</div>
            </div>
          ) : projectId && (!projectReady || projectQuery.isError) ? (
            <section className="mx-auto grid min-h-72 max-w-2xl content-center gap-4 border border-border bg-surface p-6 sm:p-8" aria-labelledby="project-scope-error-title" role="alert">
              <AlertTriangle className="size-7 text-inconclusive" aria-hidden="true" />
              <div>
                <h1 id="project-scope-error-title" className="font-display text-3xl font-bold">{scopeErrorTitle}</h1>
                <p className="mt-2 text-muted-foreground">{scopeErrorMessage}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {scopeErrorStatus === 401 ? (
                  <Button onClick={async () => { await logout(); navigate("/login", { replace: true, state: { from: location.pathname } }); }}>Sign in again</Button>
                ) : (
                  <Button onClick={() => void projectQuery.refetch()} loading={projectQuery.isFetching}><RefreshCw className="size-4" aria-hidden="true" />Try again</Button>
                )}
                <Button variant="outline" onClick={() => navigate("/projects", { replace: true })}><ArrowLeft className="size-4" aria-hidden="true" />Back to projects</Button>
              </div>
            </section>
          ) : (
            <div key={location.pathname} className="observatory-reveal"><Outlet /></div>
          )}
        </div>
      </main>
    </div>
  );
}
