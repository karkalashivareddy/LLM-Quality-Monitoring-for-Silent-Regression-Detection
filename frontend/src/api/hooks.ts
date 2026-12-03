import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";

// Types
export interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
  role: string;
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface DatasetVersion {
  id: string;
  version: number;
  description: string;
  item_count: number;
  created_at: string;
}

export interface DatasetItem {
  id: string;
  input: string;
  expected_output: string;
  rubric: string;
  tags: string[];
  created_at: string;
}

export interface PromptVersion {
  id: string;
  name: string;
  template: string;
  description: string;
  version: number;
  created_at: string;
}

export interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  model: string;
  parameters: Record<string, any>;
  created_at: string;
}

export interface EvalRun {
  id: string;
  dataset_version_id: string;
  prompt_version_id: string;
  model_config_id: string;
  status: string;
  total_items: number;
  completed_items: number;
  failed_items: number;
  created_at: string;
}

export interface RunItem {
  id: string;
  dataset_item_id: string;
  input: string;
  output: string;
  status: string;
  latency_ms: number;
  token_count: number;
  created_at: string;
}

export interface ComparisonReport {
  id: string;
  baseline_run_id: string;
  candidate_run_id: string;
  dataset_version_id: string;
  verdict: string;
  metrics: MetricComparison[];
  summary: string;
  samples_needed: number;
  created_at: string;
}

export interface MetricComparison {
  name: string;
  is_binary: boolean;
  baseline_value: number;
  candidate_value: number;
  diff: number;
  p_value: number;
  ci_lower: number;
  ci_upper: number;
  adjusted_p_value: number;
  significant: boolean;
  practically_significant: boolean;
  details: string;
}

export interface GatePolicy {
  id: string;
  name: string;
  description: string;
  alpha: number;
  target_power: number;
  metrics: MetricGateConfig[];
  enabled: boolean;
  created_at: string;
}

export interface MetricGateConfig {
  name: string;
  binary: boolean;
  tolerance: number;
  higher_is_better: boolean;
}

export interface Alert {
  id: string;
  gate_policy_id: string;
  comparison_report_id: string;
  type: string;
  severity: string;
  message: string;
  acknowledged: boolean;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  created_at: string;
}

export interface TrendPoint {
  id: string;
  metric_name: string;
  value: number;
  run_id: string;
  recorded_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ access_token: string; user: { id: string; email: string; name: string } }>("/auth/login", { email, password }),
  logout: () => api.post("/auth/logout", {}),
  me: () => api.get<{ id: string; email: string; name: string }>("/auth/me"),
};

// Projects
export const projectsApi = {
  list: () => api.get<Project[]>("/projects"),
  create: (name: string, description: string) => api.post<Project>("/projects", { name, description }),
  get: (id: string) => api.get<Project>(`/projects/${id}`),
  update: (id: string, data: Partial<Project>) => api.patch<Project>(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  members: (projectId: string) => api.get<{ user_id: string; role: string }[]>(`/projects/${projectId}/members`),
  addMember: (projectId: string, email: string, role: string) => api.post(`/projects/${projectId}/members`, { email, role }),
  removeMember: (projectId: string, userId: string) => api.delete(`/projects/${projectId}/members/${userId}`),
  updateMemberRole: (projectId: string, userId: string, role: string) => api.patch(`/projects/${projectId}/members/${userId}`, { role }),
};

// Datasets
export const datasetsApi = {
  list: (projectId: string, page = 1, size = 20) => api.get<PaginatedResponse<Dataset>>(`/projects/${projectId}/datasets?page=${page}&size=${size}`),
  create: (projectId: string, name: string, description: string) => api.post<Dataset>(`/projects/${projectId}/datasets`, { name, description }),
  get: (projectId: string, id: string) => api.get<Dataset>(`/projects/${projectId}/datasets/${id}`),
  update: (projectId: string, id: string, data: Partial<Dataset>) => api.patch<Dataset>(`/projects/${projectId}/datasets/${id}`, data),
  delete: (projectId: string, id: string) => api.delete(`/projects/${projectId}/datasets/${id}`),
  versions: (projectId: string, datasetId: string, page = 1, size = 20) => api.get<PaginatedResponse<DatasetVersion>>(`/projects/${projectId}/datasets/${datasetId}/versions?page=${page}&size=${size}`),
  createVersion: (projectId: string, datasetId: string, description: string, items: { input: string; expected_output: string; rubric: string; tags: string[] }[]) => api.post<DatasetVersion>(`/projects/${projectId}/datasets/${datasetId}/versions`, { description, items }),
  getVersion: (projectId: string, datasetId: string, version: number) => api.get<DatasetVersion>(`/projects/${projectId}/datasets/${datasetId}/versions/${version}`),
  items: (projectId: string, datasetId: string, version: number, page = 1, size = 50) => api.get<PaginatedResponse<DatasetItem>>(`/projects/${projectId}/datasets/${datasetId}/versions/${version}/items?page=${page}&size=${size}`),
  lockVersion: (projectId: string, datasetId: string, version: number) => api.post(`/projects/${projectId}/datasets/${datasetId}/versions/${version}/lock`, {}),
};

// Prompts
export const promptsApi = {
  list: (projectId: string, page = 1, size = 20) => api.get<PaginatedResponse<PromptVersion>>(`/projects/${projectId}/prompts?page=${page}&size=${size}`),
  create: (projectId: string, name: string, template: string, description: string) => api.post<PromptVersion>(`/projects/${projectId}/prompts`, { name, template, description }),
  get: (projectId: string, id: string) => api.get<PromptVersion>(`/projects/${projectId}/prompts/${id}`),
  update: (projectId: string, id: string, data: Partial<PromptVersion>) => api.patch<PromptVersion>(`/projects/${projectId}/prompts/${id}`, data),
  delete: (projectId: string, id: string) => api.delete(`/projects/${projectId}/prompts/${id}`),
};

// Models
export const modelsApi = {
  list: (projectId: string, page = 1, size = 20) => api.get<PaginatedResponse<ModelConfig>>(`/projects/${projectId}/models?page=${page}&size=${size}`),
  create: (projectId: string, data: { name: string; provider: string; model: string; parameters: Record<string, any>; encrypted_api_key: string }) => api.post<ModelConfig>(`/projects/${projectId}/models`, data),
  get: (projectId: string, id: string) => api.get<ModelConfig>(`/projects/${projectId}/models/${id}`),
  update: (projectId: string, id: string, data: Partial<ModelConfig>) => api.patch<ModelConfig>(`/projects/${projectId}/models/${id}`, data),
  delete: (projectId: string, id: string) => api.delete(`/projects/${projectId}/models/${id}`),
};

// Runs
export const runsApi = {
  list: (projectId: string, page = 1, size = 20) => api.get<PaginatedResponse<EvalRun>>(`/projects/${projectId}/runs?page=${page}&size=${size}`),
  create: (projectId: string, data: { dataset_version_id: string; prompt_version_id: string; model_config_id: string }) => api.post<EvalRun>(`/projects/${projectId}/runs`, data),
  get: (projectId: string, id: string) => api.get<EvalRun>(`/projects/${projectId}/runs/${id}`),
  start: (projectId: string, runId: string, items: { dataset_item_id: string; input: string }[]) => api.post(`/projects/${projectId}/runs/${runId}/start`, { items }),
  items: (projectId: string, runId: string, page = 1, size = 50) => api.get<PaginatedResponse<RunItem>>(`/projects/${projectId}/runs/${runId}/items?page=${page}&size=${size}`),
  execute: (projectId: string, runId: string) => api.post(`/projects/${projectId}/runs/${runId}/execute`, {}),
  cancel: (projectId: string, runId: string) => api.post(`/projects/${projectId}/runs/${runId}/cancel`, {}),
};

// Comparisons
export const comparisonsApi = {
  list: (projectId: string, page = 1, size = 20) => api.get<PaginatedResponse<ComparisonReport>>(`/projects/${projectId}/comparisons?page=${page}&size=${size}`),
  create: (projectId: string, data: { baseline_run_id: string; candidate_run_id: string; dataset_version_id: string; gate_policy_id?: string }) => api.post<ComparisonReport>(`/projects/${projectId}/comparisons`, data),
  get: (projectId: string, id: string) => api.get<ComparisonReport>(`/projects/${projectId}/comparisons/${id}`),
};

// Gates
export const gatesApi = {
  list: (projectId: string, page = 1, size = 20) => api.get<PaginatedResponse<GatePolicy>>(`/projects/${projectId}/gates?page=${page}&size=${size}`),
  create: (projectId: string, data: { name: string; description: string; alpha: number; target_power: number; metrics: MetricGateConfig[] }) => api.post<GatePolicy>(`/projects/${projectId}/gates`, data),
  get: (projectId: string, id: string) => api.get<GatePolicy>(`/projects/${projectId}/gates/${id}`),
  disable: (projectId: string, id: string) => api.post(`/projects/${projectId}/gates/${id}/disable`, {}),
};

// Alerts
export const alertsApi = {
  list: (projectId: string, acknowledged?: boolean, page = 1, size = 20) => api.get<PaginatedResponse<Alert>>(`/projects/${projectId}/alerts?acknowledged=${acknowledged}&page=${page}&size=${size}`),
  acknowledge: (projectId: string, id: string) => api.post(`/projects/${projectId}/alerts/${id}/acknowledge`, {}),
};

// Trends
export const trendsApi = {
  list: (projectId: string, metricName?: string, page = 1, size = 50) => api.get<PaginatedResponse<TrendPoint>>(`/projects/${projectId}/trends?metric_name=${metricName || ""}&page=${page}&size=${size}`),
};

// React Query Hooks
export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: projectsApi.list,
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: ["projects", id],
    queryFn: () => projectsApi.get(id),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description: string }) => projectsApi.create(data.name, data.description),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });
}

export function useDatasets(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["datasets", projectId, page, size],
    queryFn: () => datasetsApi.list(projectId, page, size),
    enabled: !!projectId,
  });
}

export function useCreateDataset(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description: string }) => datasetsApi.create(projectId, data.name, data.description),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["datasets", projectId] }),
  });
}

export function useDatasetVersions(projectId: string, datasetId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["datasetVersions", projectId, datasetId, page, size],
    queryFn: () => datasetsApi.versions(projectId, datasetId, page, size),
    enabled: !!projectId && !!datasetId,
  });
}

export function useCreateDatasetVersion(projectId: string, datasetId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { description: string; items: { input: string; expected_output: string; rubric: string; tags: string[] }[] }) => datasetsApi.createVersion(projectId, datasetId, data.description, data.items),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["datasetVersions", projectId, datasetId] }),
  });
}

export function useDatasetItems(projectId: string, datasetId: string, version: number, page = 1, size = 50) {
  return useQuery({
    queryKey: ["datasetItems", projectId, datasetId, version, page, size],
    queryFn: () => datasetsApi.items(projectId, datasetId, version, page, size),
    enabled: !!projectId && !!datasetId,
  });
}

export function usePrompts(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["prompts", projectId, page, size],
    queryFn: () => promptsApi.list(projectId, page, size),
    enabled: !!projectId,
  });
}

export function useCreatePrompt(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; template: string; description: string }) => promptsApi.create(projectId, data.name, data.template, data.description),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["prompts", projectId] }),
  });
}

export function useModels(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["models", projectId, page, size],
    queryFn: () => modelsApi.list(projectId, page, size),
    enabled: !!projectId,
  });
}

export function useCreateModel(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; provider: string; model: string; parameters: Record<string, any>; encrypted_api_key: string }) => modelsApi.create(projectId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["models", projectId] }),
  });
}

export function useRuns(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["runs", projectId, page, size],
    queryFn: () => runsApi.list(projectId, page, size),
    enabled: !!projectId,
  });
}

export function useRun(projectId: string, runId: string) {
  return useQuery({
    queryKey: ["runs", projectId, runId],
    queryFn: () => runsApi.get(projectId, runId),
    enabled: !!projectId && !!runId,
  });
}

export function useRunItems(projectId: string, runId: string, page = 1, size = 50) {
  return useQuery({
    queryKey: ["runItems", projectId, runId, page, size],
    queryFn: () => runsApi.items(projectId, runId, page, size),
    enabled: !!projectId && !!runId,
  });
}

export function useStartRun(projectId: string, runId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: { dataset_item_id: string; input: string }[]) => runsApi.start(projectId, runId, items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["runs", projectId, runId] });
      queryClient.invalidateQueries({ queryKey: ["runItems", projectId, runId] });
    },
  });
}

export function useExecuteRun(projectId: string, runId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => runsApi.execute(projectId, runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["runs", projectId, runId] });
      queryClient.invalidateQueries({ queryKey: ["runItems", projectId, runId] });
    },
  });
}

export function useCancelRun(projectId: string, runId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => runsApi.cancel(projectId, runId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["runs", projectId, runId] }),
  });
}

export function useCreateRun(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { dataset_version_id: string; prompt_version_id: string; model_config_id: string }) => runsApi.create(projectId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["runs", projectId] }),
  });
}

export function useComparisons(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["comparisons", projectId, page, size],
    queryFn: () => comparisonsApi.list(projectId, page, size),
    enabled: !!projectId,
  });
}

export function useCreateComparison(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { baseline_run_id: string; candidate_run_id: string; dataset_version_id: string; gate_policy_id?: string }) => comparisonsApi.create(projectId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["comparisons", projectId] }),
  });
}

export function useComparison(projectId: string, id: string) {
  return useQuery({
    queryKey: ["comparisons", projectId, id],
    queryFn: () => comparisonsApi.get(projectId, id),
    enabled: !!projectId && !!id,
  });
}

export function useGates(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["gates", projectId, page, size],
    queryFn: () => gatesApi.list(projectId, page, size),
    enabled: !!projectId,
  });
}

export function useCreateGate(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description: string; alpha: number; target_power: number; metrics: MetricGateConfig[] }) => gatesApi.create(projectId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gates", projectId] }),
  });
}

export function useAlerts(projectId: string, acknowledged?: boolean, page = 1, size = 20) {
  return useQuery({
    queryKey: ["alerts", projectId, acknowledged, page, size],
    queryFn: () => alertsApi.list(projectId, acknowledged, page, size),
    enabled: !!projectId,
  });
}

export function useAcknowledgeAlert(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => alertsApi.acknowledge(projectId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts", projectId] }),
  });
}

export function useTrends(projectId: string, metricName?: string, page = 1, size = 50) {
  return useQuery({
    queryKey: ["trends", projectId, metricName, page, size],
    queryFn: () => trendsApi.list(projectId, metricName, page, size),
    enabled: !!projectId,
  });
}