import { useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle, ArrowLeft, Bell, Boxes, ChartNoAxesCombined, ChevronDown, ChevronRight, CircleGauge, Compass,
  FlaskConical, FolderKanban, GitCompareArrows, Layers3, LogOut, Menu,
  MessageSquareText, RefreshCw, ShieldCheck, SlidersHorizontal, X,
} from "lucide-react";
import { useAuth } from "@/contexts/use-auth";
import { useProject, useProjects } from "@/api/hooks";
import { ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getPageTitle, getWorkspaceHref, isWorkspaceRouteSegment } from "@/lib/navigation";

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
  const atlasSection = location.pathname.split("/")[3] ?? (projectId ? "overview" : "projects");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuWasOpenRef = useRef(false);
  const userInitial = (user?.name || user?.email || "U").slice(0, 1).toUpperCase();
  const projectReady = !!projectId && !reservedProjectSegment && projectQuery.isSuccess && !!project;
  const pageTitle = getPageTitle(location.pathname);
  const projectBase = projectId ? `/projects/${encodeURIComponent(projectId)}` : "/projects";
  const isDetail = location.pathname.split("/").filter(Boolean).length > 3;
  const detailTitle: Record<string, string> = { comparisons: "Report", datasets: "Dataset", prompts: "Prompt", models: "Model", runs: "Evaluation", gates: "Gate", alerts: "Alert", trends: "Metric" };
  const projectLabel = projectReady ? project.name : projectId ? "Checking project" : "Projects";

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
    const closeOnHistoryNavigation = () => {
      setMobileMenuOpen(false);
      setAccountOpen(false);
    };
    window.addEventListener("popstate", closeOnHistoryNavigation);
    return () => window.removeEventListener("popstate", closeOnHistoryNavigation);
  }, []);

  useEffect(() => {
    if (!accountOpen) return;
    const dismiss = (event: MouseEvent) => { if (accountRef.current && !accountRef.current.contains(event.target as Node)) setAccountOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setAccountOpen(false); };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", escape); };
  }, [accountOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      if (menuWasOpenRef.current) menuTriggerRef.current?.focus();
      menuWasOpenRef.current = false;
      return;
    }
    menuWasOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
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
    return () => { document.removeEventListener("keydown", onKeyDown); document.body.style.overflow = previousOverflow; };
  }, [mobileMenuOpen]);

  return (
    <div
      className="atlas-workspace min-h-screen bg-background text-foreground"
      onClickCapture={(event) => {
        if (event.target instanceof Element && event.target.closest("a[href]")) {
          setMobileMenuOpen(false);
          setAccountOpen(false);
        }
      }}
    >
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
          "atlas-sidebar fixed inset-y-0 left-0 z-50 flex w-[228px] flex-col border-r border-[#678171]/40 bg-[#102c20] text-[#f6f1e6] shadow-2xl shadow-black/20 transition-transform duration-200 ease-out motion-reduce:transition-none",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div className="atlas-shell-brand flex items-center justify-between border-b px-4 py-4">
          <NavLink to="/projects" onClick={() => setMobileMenuOpen(false)} className="atlas-shell-brand__link flex min-w-0 items-center gap-2.5">
            <Compass className="size-8 shrink-0" strokeWidth={1.35} aria-hidden="true" />
            <span className="min-w-0 leading-tight">
              <strong className="block font-display text-xl tracking-tight">LLMQ</strong>
              <span className="block text-xs tracking-wide">Radar Atlas</span>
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

        <div className="atlas-shell-project px-3 pt-4">
          <label className="relative block">
            <span className="sr-only">Select project</span>
            <select
              aria-label="Select project"
              title={projectReady ? project.name : "Choose a project workspace"}
              value={projectId && projectReady ? projectId : ""}
              onChange={(event) => selectProject(event.target.value)}
              className="atlas-shell-project__select min-w-0 w-full truncate appearance-none border py-2 pl-3 pr-8 text-sm outline-none"
            >
              <option value="">All projects</option>
              {projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              {projectReady && !projects.some((item) => item.id === projectId) && <option value={project.id}>{project.name}</option>}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#c8d2bd]" aria-hidden="true" />
            {projectsQuery.isError && <span className="mt-1 block text-xs" role="status">Project list unavailable</span>}
            {projectsQuery.isSuccess && projects.length === 0 && <span className="mt-1 block text-xs">No projects yet</span>}
          </label>
        </div>

        <nav className="atlas-shell-nav mt-4 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label="Workspace">
          {sections.map(({ label, icon: Icon, path }) => {
            const target = getWorkspaceHref(projectId, path);
            const disabledForNoProject = !projectId && path !== "projects";
            const disabledForUnverifiedProject = !!projectId && !projectReady;
            const disabled = disabledForNoProject || disabledForUnverifiedProject;
            const active = !disabled && (
              location.pathname === target
              || (path !== "overview" && path !== "projects" && location.pathname.startsWith(`${target}/`))
            );

            return (
              <Link
                key={path}
                to={target}
                onClick={(event) => {
                  if (disabled) {
                    event.preventDefault();
                    return;
                  }
                  setMobileMenuOpen(false);
                }}
                aria-disabled={disabled || undefined}
                aria-current={active ? "page" : undefined}
                tabIndex={disabled ? -1 : undefined}
                className={cn(
                  "atlas-shell-nav__link group flex min-h-9 items-center gap-2.5 border-l-2 px-3 py-1.5 text-sm font-medium focus-visible:outline-none",
                  active
                    ? "border-[#b6cd82] bg-[#31593d] text-white"
                    : "border-transparent text-[#d6ddce] hover:bg-white/10 hover:text-white",
                  disabled && "pointer-events-none cursor-not-allowed text-[#c8d2bd]",
                )}
              >
                <Icon className="size-[1.1rem] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="atlas-shell-footer border-t p-3">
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

      <main inert={mobileMenuOpen} className="min-h-screen lg:pl-[228px]">
        <header className="atlas-topbar sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button ref={menuTriggerRef} className="atlas-shell-control grid size-10 shrink-0 place-items-center lg:hidden" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation" aria-expanded={mobileMenuOpen}>
              <Menu className="size-5" />
            </button>
            <nav aria-label="Breadcrumb" className="min-w-0">
              <ol className="flex min-w-0 items-center gap-1.5 text-sm sm:gap-2">
                <li className="min-w-0"><Link className="atlas-breadcrumb-link block max-w-32 truncate sm:max-w-48" to="/projects" title="Projects">Projects</Link></li>
                {projectId && <><li aria-hidden="true"><ChevronRight className="size-3.5" /></li><li className="min-w-0"><Link className="atlas-breadcrumb-link block max-w-28 truncate sm:max-w-52" to={projectBase} title={projectLabel}>{projectLabel}</Link></li></>}
                {projectId && pageTitle === "Overview" && <><li aria-hidden="true"><ChevronRight className="size-3.5" /></li><li className="atlas-breadcrumb-current" aria-current="page">Overview</li></>}
                {projectId && pageTitle !== "Overview" && <><li aria-hidden="true"><ChevronRight className="size-3.5" /></li><li className="min-w-0">{isDetail ? <Link className="atlas-breadcrumb-link block max-w-24 truncate sm:max-w-40" to={getWorkspaceHref(projectId, atlasSection)}>{pageTitle}</Link> : <span className="atlas-breadcrumb-current block max-w-24 truncate sm:max-w-48" aria-current="page">{pageTitle}</span>}</li></>}
                {projectId && isDetail && <><li aria-hidden="true"><ChevronRight className="size-3.5" /></li><li className="atlas-breadcrumb-current min-w-0 max-w-24 truncate sm:max-w-40" aria-current="page" title={detailTitle[atlasSection] ?? "Detail"}>{detailTitle[atlasSection] ?? "Detail"}</li></>}
                {!projectId && <li className="sr-only" aria-current="page">Projects</li>}
              </ol>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {projectReady ? <NavLink to={getWorkspaceHref(projectId, "alerts")} className="atlas-shell-control grid size-9 place-items-center" aria-label="View alerts"><Bell className="size-[1.1rem]" /></NavLink> : <button type="button" disabled title="Select a project to view alerts" className="atlas-shell-control grid size-9 place-items-center opacity-50" aria-label="Alerts unavailable until a project is selected"><Bell className="size-[1.1rem]" aria-hidden="true" /></button>}
            <div ref={accountRef} className="relative">
              <button type="button" className="atlas-shell-account grid size-9 place-items-center rounded-full text-sm font-semibold" aria-label="Account menu" aria-expanded={accountOpen} aria-haspopup="menu" onClick={() => setAccountOpen(!accountOpen)}>{userInitial}</button>
              {accountOpen && <div className="atlas-shell-account-menu absolute right-0 top-full mt-2 w-56 border p-2 shadow-lg" role="menu"><p className="truncate px-2 py-1 text-sm font-medium" title={user?.email}>{user?.name || user?.email || "Account"}</p><p className="truncate px-2 pb-2 text-xs" title={user?.email}>{user?.email}</p><button type="button" role="menuitem" className="atlas-shell-account-action flex w-full items-center gap-2 px-2 py-2 text-sm" onClick={() => void logout()}><LogOut className="size-4" />Log out</button></div>}
            </div>
          </div>
        </header>
        <div className="page-atmosphere min-h-[calc(100vh-4rem)] p-4 sm:p-5 xl:p-6" data-atlas-section={atlasSection}>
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
