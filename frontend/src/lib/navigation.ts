const routeTitles: Record<string, string> = {
  comparisons: "Comparisons",
  datasets: "Datasets",
  gates: "Quality Gates",
  alerts: "Alerts",
  models: "Models",
  projects: "Projects",
  prompts: "Prompts",
  runs: "Evaluations",
  settings: "Settings",
  trends: "Trends",
};

export function getPageTitle(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 1 && segments[0] === "projects") return "Projects";
  if (segments[0] === "projects" && segments.length === 2) return "Overview";
  if (segments[0] === "projects" && segments.length >= 3) {
    return routeTitles[segments[2]] ?? "Overview";
  }
  return routeTitles[segments[0]] ?? "Overview";
}

export function getWorkspaceHref(projectId: string | undefined, path: string): string {
  if (path === "projects") return "/projects";
  const base = projectId ? `/projects/${encodeURIComponent(projectId)}` : "/projects";
  if (path === "overview") return base;
  return projectId ? `${base}/${path}` : "/projects";
}
