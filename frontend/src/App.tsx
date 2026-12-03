import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { queryClient } from "@/api/client";
import { AuthProvider, useAuth } from "@/contexts/auth";
import { ThemeProvider } from "@/contexts/theme";
import { Layout } from "@/components/layout/Layout";
import { SuspenseBoundary } from "@/components/SuspenseBoundary";
import { LoginPage } from "@/pages/login";
import { ProjectsPage } from "@/pages/projects";
import { ProjectPage } from "@/pages/project";
import { DatasetPage } from "@/pages/dataset";
import { PromptPage } from "@/pages/prompt";
import { ModelPage } from "@/pages/model";
import { RunPage } from "@/pages/run";
import { ComparisonPage } from "@/pages/comparison";
import { GatePage } from "@/pages/gate";
import { AlertPage } from "@/pages/alert";
import { TrendPage } from "@/pages/trend";
import { LandingPage } from "@/pages/landing";
import { NotFoundPage } from "@/pages/not-found";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<LandingPage />} />
      <Route element={<ProtectedRoute><SuspenseBoundary><Layout /></SuspenseBoundary></ProtectedRoute>}>
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId" element={<ProjectPage />} />
        <Route path="/projects/:projectId/datasets/:datasetId" element={<DatasetPage />} />
        <Route path="/projects/:projectId/prompts/:promptId" element={<PromptPage />} />
        <Route path="/projects/:projectId/models/:modelId" element={<ModelPage />} />
        <Route path="/projects/:projectId/runs/:runId" element={<RunPage />} />
        <Route path="/projects/:projectId/comparisons/:comparisonId" element={<ComparisonPage />} />
        <Route path="/projects/:projectId/gates/:gateId" element={<GatePage />} />
        <Route path="/projects/:projectId/alerts/:alertId" element={<AlertPage />} />
        <Route path="/projects/:projectId/trends/:trendId" element={<TrendPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
            <Toaster />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}