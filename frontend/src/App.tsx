import { lazy, Suspense, useLayoutEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType } from "react-router-dom";
import { queryClient } from "@/api/client";
import { AuthProvider } from "@/contexts/auth";
import { useAuth } from "@/contexts/use-auth";
import { ThemeProvider } from "@/contexts/theme";
import { PageSkeleton, SuspenseBoundary } from "@/components/SuspenseBoundary";

const LoginPage = lazy(() => import("@/pages/login").then((module) => ({ default: module.LoginPage })));
const ProjectsPage = lazy(() => import("@/pages/projects").then((module) => ({ default: module.ProjectsPage })));
const ProjectPage = lazy(() => import("@/pages/project").then((module) => ({ default: module.ProjectPage })));
const DatasetPage = lazy(() => import("@/pages/dataset").then((module) => ({ default: module.DatasetPage })));
const PromptPage = lazy(() => import("@/pages/prompt").then((module) => ({ default: module.PromptPage })));
const ModelPage = lazy(() => import("@/pages/model").then((module) => ({ default: module.ModelPage })));
const ModelsListPage = lazy(() => import("@/pages/models-list").then((module) => ({ default: module.ModelsListPage })));
const RunPage = lazy(() => import("@/pages/run").then((module) => ({ default: module.RunPage })));
const RunListPage = lazy(() => import("@/pages/run").then((module) => ({ default: module.RunListPage })));
const ComparisonPage = lazy(() => import("@/pages/comparison").then((module) => ({ default: module.ComparisonPage })));
const ComparisonsListPage = lazy(() => import("@/pages/comparison").then((module) => ({ default: module.ComparisonsListPage })));
const GatePage = lazy(() => import("@/pages/gate").then((module) => ({ default: module.GatePage })));
const GatesListPage = lazy(() => import("@/pages/gate").then((module) => ({ default: module.GatesListPage })));
const SettingsPage = lazy(() => import("@/pages/settings").then((module) => ({ default: module.SettingsPage })));
const TrendPage = lazy(() => import("@/pages/trend").then((module) => ({ default: module.TrendPage })));
const AlertPage = lazy(() => import("@/pages/alert").then((module) => ({ default: module.AlertPage })));
const AlertsPage = lazy(() => import("@/pages/alert").then((module) => ({ default: module.AlertsPage })));
const LandingPage = lazy(() => import("@/pages/landing").then((module) => ({ default: module.LandingPage })));
const NotFoundPage = lazy(() => import("@/pages/not-found").then((module) => ({ default: module.NotFoundPage })));
const Layout = lazy(() => import("@/components/layout/Layout").then((module) => ({ default: module.Layout })));
const Toaster = lazy(() => import("@/components/ui/toaster").then((module) => ({ default: module.Toaster })));

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground" role="status" aria-live="polite">
      <div className="w-full max-w-2xl space-y-6">
        <div className="border-b border-border pb-4">
          <strong className="font-display text-2xl">LLMQ</strong>
          <p className="mt-2 text-sm text-muted-foreground">Restoring your workspace…</p>
        </div>
        <PageSkeleton />
      </div>
    </main>
  );
  return user ? <>{children}<Suspense fallback={null}><Toaster /></Suspense></> : <Navigate to="/login" replace />;
}

function RouteScrollReset() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (hash || navigationType === "POP") return;
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    requestAnimationFrame(() => { root.style.scrollBehavior = previousBehavior; });
  }, [hash, navigationType, pathname]);

  return null;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<SuspenseBoundary><LoginPage /></SuspenseBoundary>} />
      <Route path="/" element={<SuspenseBoundary><LandingPage /></SuspenseBoundary>} />
      <Route element={<ProtectedRoute><SuspenseBoundary><Layout /></SuspenseBoundary></ProtectedRoute>}>
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId" element={<ProjectPage />} />
        <Route path="/projects/:projectId/datasets" element={<DatasetPage />} />
        <Route path="/projects/:projectId/datasets/:datasetId" element={<DatasetPage />} />
        <Route path="/projects/:projectId/prompts" element={<PromptPage />} />
        <Route path="/projects/:projectId/prompts/:promptId" element={<PromptPage />} />
        <Route path="/projects/:projectId/models" element={<ModelsListPage />} />
        <Route path="/projects/:projectId/models/:modelId" element={<ModelPage />} />
        <Route path="/projects/:projectId/runs" element={<RunListPage />} />
        <Route path="/projects/:projectId/runs/:runId" element={<RunPage />} />
        <Route path="/projects/:projectId/comparisons" element={<ComparisonsListPage />} />
        <Route path="/projects/:projectId/comparisons/:comparisonId" element={<ComparisonPage />} />
        <Route path="/projects/:projectId/gates" element={<GatesListPage />} />
        <Route path="/projects/:projectId/gates/:gateId" element={<GatePage />} />
        <Route path="/projects/:projectId/alerts" element={<AlertsPage />} />
        <Route path="/projects/:projectId/alerts/:alertId" element={<AlertPage />} />
        <Route path="/projects/:projectId/trends/:metricName" element={<TrendPage />} />
        <Route path="/projects/:projectId/trends" element={<TrendPage />} />
        <Route path="/projects/:projectId/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<SuspenseBoundary><NotFoundPage /></SuspenseBoundary>} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <RouteScrollReset />
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
