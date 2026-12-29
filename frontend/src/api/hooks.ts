import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { mapTrendPoint } from "@/lib/trend-data";

// Types
export interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
  role: string;
}

export interface ProjectMember {
  user_id: string;
  email: string;
  role: string;
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  created_at: string;
  version_count?: number;
}

export interface DatasetVersion {
  id: string;
  version: number;
  description: string;
  item_count: number;
  created_at: string;
  dataset_name?: string;
  dataset_id?: string;
  locked?: boolean;
  hash?: string;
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
  lineage_id?: string | null;
  parent_version_id?: string | null;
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

export interface RunSnapshot { modelConfigSnapshot?: { provider?: string; model?: string; parameters?: Record<string, unknown> }; metricDefinitions?: { name: string }[]; datasetHash?: string; createdAt?: string; }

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
  expected_output: string;
  rubric: string;
  output: string;
  status: string;
  latency_ms: number;
  token_count: number;
  scores: { name: string; value: number }[];
  created_at: string;
}

export interface ComparisonReport {
  id: string;
  gate_policy_id?: string;
  baseline_run_id: string;
  candidate_run_id: string;
  dataset_version_id: string;
  verdict: string;
  metrics: MetricComparison[];
  summary: string;
  samples_needed: number;
  created_at: string;
}

export interface PairedEvidence {
  metric_name: string;
  total_matched: number;
  missing_baseline: number;
  missing_candidate: number;
  invalid_values: number;
  items: { dataset_item_id: string; input: string; baseline: number; candidate: number }[];
  page: number;
  size: number;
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
  sample_count?: number;
  tolerance?: number;
  higher_is_better?: boolean;
  test_method?: string;
  interval_method?: string;
  correction_method?: string;
  decision?: string;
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
  value: number | null;
  run_id: string;
  recorded_at: string;
}

export interface TrendMetric {
  name: string;
  unit: string | null;
  higher_is_better: boolean | null;
  definition: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

function toPage<T>(data: any, fallbackPage = 1, fallbackSize = 20): PaginatedResponse<T> {
  if (Array.isArray(data)) {
    return { items: data as T[], total: data.length, page: fallbackPage, size: fallbackSize, pages: 1 };
  }
  if (data && Array.isArray(data.items)) {
    return {
      items: data.items as T[],
      total: Number(data.total ?? data.items.length ?? 0),
      page: Number(data.page ?? fallbackPage),
      size: Number(data.size ?? fallbackSize),
      pages: Number(data.pages ?? 1),
    };
  }
  // Spring Data Page
  if (data && Array.isArray(data.content)) {
    const size = Number(data.size ?? fallbackSize);
    const total = Number(data.totalElements ?? data.content.length ?? 0);
    const pages = Number(data.totalPages ?? (size > 0 ? Math.max(1, Math.ceil(total / size)) : 1));
    return {
      items: data.content as T[],
      total,
      page: Number((data.number ?? (fallbackPage - 1)) + 1),
      size,
      pages,
    };
  }
  return { items: [], total: 0, page: fallbackPage, size: fallbackSize, pages: 1 };
}

// Auth
function mapProject(p: any): Project {
  return { id: p.id, name: p.name, description: p.description ?? '', created_at: p.created_at ?? p.createdAt ?? '', role: p.role ?? 'VIEWER' };
}
function mapDataset(d: any): Dataset {
  return { id: d.id, name: d.name, description: d.description ?? '', created_at: d.created_at ?? d.createdAt ?? '', version_count: d.version_count ?? d.versionCount ?? 0 };
}
function mapDatasetVersion(v: any): DatasetVersion {
  return { id: v.id, version: v.version, description: v.description ?? '', item_count: v.item_count ?? v.itemCount ?? 0, created_at: v.created_at ?? v.createdAt ?? '', locked: v.locked, hash: v.hash, dataset_name: v.dataset_name, dataset_id: v.dataset_id };
}
function mapDatasetItem(i: any): DatasetItem {
  return { id: i.id, input: i.input ?? '', expected_output: i.expected_output ?? i.expectedOutput ?? '', rubric: i.rubric ?? '', tags: i.tags ?? [], created_at: i.created_at ?? i.createdAt ?? '' };
}
function mapPrompt(p: any): PromptVersion {
  return { id: p.id, name: p.name, template: p.template ?? '', description: p.description ?? '', version: p.version ?? 1, lineage_id: p.lineage_id ?? p.lineageId ?? null, parent_version_id: p.parent_version_id ?? p.parentVersionId ?? null, created_at: p.created_at ?? p.createdAt ?? '' };
}
function mapModel(m: any): ModelConfig {
  return { id: m.id, name: m.name, provider: m.provider, model: m.model, parameters: m.parameters ?? {}, created_at: m.created_at ?? m.createdAt ?? '' };
}
function mapRun(r: any): EvalRun {
  return { id: r.id, dataset_version_id: r.dataset_version_id ?? r.datasetVersionId, prompt_version_id: r.prompt_version_id ?? r.promptVersionId, model_config_id: r.model_config_id ?? r.modelConfigId, status: r.status, total_items: r.total_items ?? r.totalItems ?? 0, completed_items: r.completed_items ?? r.completedItems ?? 0, failed_items: r.failed_items ?? r.failedItems ?? 0, created_at: r.created_at ?? r.createdAt ?? '' };
}
function mapRunItem(i: any): RunItem {
  return { id: i.id, dataset_item_id: i.dataset_item_id ?? i.datasetItemId ?? '', input: i.input ?? '', expected_output: i.expected_output ?? i.expectedOutput ?? '', rubric: i.rubric ?? '', output: i.output ?? '', status: i.status ?? '', latency_ms: i.latency_ms ?? i.latencyMs ?? 0, token_count: i.token_count ?? i.tokenCount ?? 0, scores: (i.scores ?? []).map((score: any) => ({ name: score.name ?? score.metricName ?? '', value: Number(score.value ?? 0) })), created_at: i.created_at ?? i.createdAt ?? '' };
}
function mapMetric(m: any): MetricComparison {
  return { name: m.name, is_binary: m.is_binary ?? m.isBinary ?? false, baseline_value: Number(m.baseline_value ?? m.baselineValue ?? NaN), candidate_value: Number(m.candidate_value ?? m.candidateValue ?? NaN), diff: Number(m.diff ?? NaN), p_value: Number(m.p_value ?? m.pValue ?? NaN), ci_lower: Number(m.ci_lower ?? m.ciLower ?? NaN), ci_upper: Number(m.ci_upper ?? m.ciUpper ?? NaN), adjusted_p_value: Number(m.adjusted_p_value ?? m.adjustedPValue ?? NaN), significant: !!(m.significant), practically_significant: !!(m.practically_significant ?? m.practicallySignificant), sample_count: m.sample_count ?? m.sampleCount, tolerance: m.tolerance, higher_is_better: m.higher_is_better ?? m.higherIsBetter, test_method: m.test_method ?? m.testMethod, interval_method: m.interval_method ?? m.intervalMethod, correction_method: m.correction_method ?? m.correctionMethod, decision: m.decision, details: m.details ?? '' };
}
function mapComparison(c: any): ComparisonReport {
  return { id: c.id, gate_policy_id: c.gate_policy_id ?? c.gatePolicyId, baseline_run_id: c.baseline_run_id ?? c.baselineRunId, candidate_run_id: c.candidate_run_id ?? c.candidateRunId, dataset_version_id: c.dataset_version_id ?? c.datasetVersionId, verdict: c.verdict, metrics: (c.metrics ?? []).map(mapMetric), summary: c.summary ?? '', samples_needed: c.samples_needed ?? c.samplesNeeded ?? 0, created_at: c.created_at ?? c.createdAt ?? '' };
}
function mapGate(g: any): GatePolicy {
  return { id: g.id, name: g.name, description: g.description ?? '', alpha: g.alpha ?? 0.05, target_power: g.target_power ?? g.targetPower ?? 0.8, metrics: (g.metrics ?? []).map((m:any)=>({ name:m.name, binary:!!m.binary, tolerance:m.tolerance ?? 0, higher_is_better: !!(m.higher_is_better ?? m.higherIsBetter) })), enabled: g.enabled ?? true, created_at: g.created_at ?? g.createdAt ?? '' };
}
function mapAlert(a: any): Alert {
  return { id: a.id, gate_policy_id: a.gate_policy_id ?? a.gatePolicyId ?? '', comparison_report_id: a.comparison_report_id ?? a.comparisonReportId ?? '', type: a.type, severity: a.severity, message: a.message ?? '', acknowledged: !!a.acknowledged, acknowledged_at: a.acknowledged_at ?? a.acknowledgedAt ?? null, acknowledged_by: a.acknowledged_by ?? a.acknowledgedBy ?? null, created_at: a.created_at ?? a.createdAt ?? '' };
}
function mapTrend(t: any): TrendPoint {
  return mapTrendPoint(t);
}

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ accessToken?: string; access_token?: string; user: { id: string; email: string; role?: string; name?: string } }>("/auth/login", { email, password }),
  logout: () => api.post("/auth/logout", {}),
  me: () => api.get<{ id: string; email: string; role?: string; name?: string }>("/me"),
};

// Projects
export const projectsApi = {
  list: async () => (await api.get<any[]>("/projects")).map(mapProject),
  create: async (name: string, description: string) => mapProject(await api.post<any>("/projects", { name, description, slug: name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'') })),
  get: async (id: string) => mapProject(await api.get<any>(`/projects/${id}`)),
  update: async (id: string, data: Partial<Project>) => mapProject(await api.patch<any>(`/projects/${id}`, { name: data.name, description: data.description })),
  delete: (id: string) => api.delete(`/projects/${id}`),
  members: async (projectId: string) => {
    const rows = await api.get<any[]>(`/projects/${projectId}/members`);
    return (rows || []).map((m: any) => ({ user_id: m.user_id ?? m.userId, email: m.email ?? (m.user_id ?? m.userId ?? ''), role: m.role }));
  },
  addMember: (projectId: string, email: string, role: string) => api.post(`/projects/${projectId}/members`, { email, role }),
  removeMember: (projectId: string, userId: string) => api.delete(`/projects/${projectId}/members/${userId}`),
  updateMemberRole: (projectId: string, userId: string, role: string) => api.patch(`/projects/${projectId}/members/${userId}`, { role }),
};

// Datasets
export const datasetsApi = {
  list: async (projectId: string, page = 1, size = 20) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/datasets?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapDataset) }; },
  create: async (projectId: string, name: string, description: string) => mapDataset(await api.post<any>(`/projects/${projectId}/datasets`, { name, description })),
  get: async (projectId: string, id: string) => mapDataset(await api.get<any>(`/projects/${projectId}/datasets/${id}`)),
  update: async (_projectId: string, _id: string, _data: Partial<Dataset>) => { throw new Error('Dataset update is not implemented in the backend API yet.'); },
  delete: (projectId: string, id: string) => api.delete(`/projects/${projectId}/datasets/${id}`),
  versions: async (projectId: string, datasetId: string, page = 1, size = 20) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/datasets/${datasetId}/versions?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapDatasetVersion) }; },
  createVersion: (projectId: string, datasetId: string, description: string, items: { input: string; expected_output: string; rubric: string; tags: string[] }[]) => api.post<DatasetVersion>(`/projects/${projectId}/datasets/${datasetId}/versions`, { description, items: items.map(i => ({ input: i.input, expectedOutput: i.expected_output, rubric: i.rubric, tags: i.tags })) }),
  getVersion: async (projectId: string, datasetId: string, version: number) => mapDatasetVersion(await api.get<any>(`/projects/${projectId}/datasets/${datasetId}/versions/${version}`)),
  items: async (projectId: string, datasetId: string, version: number, page = 1, size = 50) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/datasets/${datasetId}/versions/${version}/items?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapDatasetItem) }; },
  lockVersion: (projectId: string, datasetId: string, version: number) => api.post(`/projects/${projectId}/datasets/${datasetId}/versions/${version}/lock`, {}),
};

// Prompts
export const promptsApi = {
  list: async (projectId: string, page = 1, size = 20) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/prompts?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapPrompt) }; },
  create: async (projectId: string, name: string, template: string, description: string) => mapPrompt(await api.post<any>(`/projects/${projectId}/prompts`, { name, template, description })),
  get: async (projectId: string, id: string) => mapPrompt(await api.get<any>(`/projects/${projectId}/prompts/${id}`)),
  lineage: async (projectId: string, id: string, page = 1, size = 20) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/prompts/${id}/versions?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapPrompt) }; },
  createVersion: async (projectId: string, id: string, template: string, description: string) => mapPrompt(await api.post<any>(`/projects/${projectId}/prompts/${id}/versions`, { template, description })),
  update: async (_projectId: string, _id: string, _data: Partial<PromptVersion>) => { throw new Error('Prompt update is not implemented in the backend API yet.'); },
  delete: (projectId: string, id: string) => api.delete(`/projects/${projectId}/prompts/${id}`),
};

// Models
export interface ModelTestResult {
  success: boolean;
  latency_ms: number;
  model_name: string;
  error?: string;
}

export const modelsApi = {
  list: async (projectId: string, page = 1, size = 20) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/models?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapModel) }; },
  create: async (projectId: string, data: { name: string; provider: string; model: string; parameters: Record<string, any>; apiKey?: string }) => mapModel(await api.post<any>(`/projects/${projectId}/models`, { name: data.name, provider: data.provider, model: data.model, parameters: data.parameters, apiKey: data.apiKey })),
  get: async (projectId: string, id: string) => mapModel(await api.get<any>(`/projects/${projectId}/models/${id}`)),
  update: async (projectId: string, id: string, data: any) => mapModel(await api.patch<any>(`/projects/${projectId}/models/${id}`, { name: data.name, provider: data.provider, model: data.model, parameters: data.parameters, apiKey: data.apiKey ?? data.api_key })),
  delete: (projectId: string, id: string) => api.delete(`/projects/${projectId}/models/${id}`),
  test: async (projectId: string, id: string) => {
    const r: any = await api.post<any>(`/projects/${projectId}/models/${id}/test`, {});
    return { success: !!r.success, latency_ms: Number(r.latency_ms ?? r.latencyMs ?? 0), model_name: r.model_name ?? r.modelName ?? '', error: r.error } as ModelTestResult;
  },
};

// Runs
export const runsApi = {
  list: async (projectId: string, page = 1, size = 20) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/runs?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapRun) }; },
  create: async (projectId: string, data: { dataset_version_id: string; prompt_version_id: string; model_config_id: string }) => mapRun(await api.post<any>(`/projects/${projectId}/runs`, { datasetVersionId: data.dataset_version_id, promptVersionId: data.prompt_version_id, modelConfigId: data.model_config_id })),
  get: async (projectId: string, id: string) => mapRun(await api.get<any>(`/projects/${projectId}/runs/${id}`)),
  snapshot: (projectId: string, id: string) => api.get<RunSnapshot>(`/projects/${projectId}/runs/${id}/snapshot`),
  items: async (projectId: string, runId: string, page = 1, size = 50, sort = "datasetItemId,asc") => { const params = new URLSearchParams({ page: String(page - 1), size: String(size), sort }); const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/runs/${runId}/items?${params.toString()}`), page, size); return { ...p, items: p.items.map(mapRunItem) }; },
  execute: (projectId: string, runId: string) => api.post(`/projects/${projectId}/runs/${runId}/execute`, {}),
  cancel: (projectId: string, runId: string) => api.post(`/projects/${projectId}/runs/${runId}/cancel`, {}),
};

// Comparisons
export interface PairedEvidencePage {
  metric_name: string;
  total_matched: number;
  missing_baseline: number;
  missing_candidate: number;
  invalid_values: number;
  items: { dataset_item_id: string; input: string; baseline: number; candidate: number }[];
  page: number;
  size: number;
}

export const comparisonsApi = {
  list: async (projectId: string, page = 1, size = 20) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/comparisons?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapComparison) }; },
  create: async (projectId: string, data: { baseline_run_id: string; candidate_run_id: string; dataset_version_id: string; gate_policy_id?: string }) => mapComparison(await api.post<any>(`/projects/${projectId}/comparisons`, { baselineRunId: data.baseline_run_id, candidateRunId: data.candidate_run_id, datasetVersionId: data.dataset_version_id, gatePolicyId: data.gate_policy_id })),
  get: async (projectId: string, id: string) => mapComparison(await api.get<any>(`/projects/${projectId}/comparisons/${id}`)),
  evidence: async (projectId: string, id: string, metricName: string, page = 1, size = 10): Promise<PairedEvidencePage> => {
    const r = await api.get<any>(`/projects/${projectId}/comparisons/${id}/evidence?metricName=${encodeURIComponent(metricName)}&page=${page - 1}&size=${size}`);
    return { metric_name: r.metricName as string, total_matched: Number(r.totalMatched), missing_baseline: Number(r.missingBaseline), missing_candidate: Number(r.missingCandidate), invalid_values: Number(r.invalidValues), items: (r.items ?? []).map((item: any) => ({ dataset_item_id: String(item.datasetItemId), input: String(item.input ?? ""), baseline: Number(item.baseline), candidate: Number(item.candidate) })), page: Number(r.page) + 1, size: Number(r.size) };
  },
};

// Gates
export const gatesApi = {
  list: async (projectId: string, page = 1, size = 20) => { const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/gates?page=${page - 1}&size=${size}`), page, size); return { ...p, items: p.items.map(mapGate) }; },
  create: async (projectId: string, data: { name: string; description: string; alpha: number; target_power: number; metrics: MetricGateConfig[] }) => mapGate(await api.post<any>(`/projects/${projectId}/gates`, { name: data.name, description: data.description, alpha: data.alpha, targetPower: data.target_power, metrics: data.metrics.map(m => ({ name: m.name, binary: m.binary, tolerance: m.tolerance, higherIsBetter: m.higher_is_better })) })),
  get: async (projectId: string, id: string) => mapGate(await api.get<any>(`/projects/${projectId}/gates/${id}`)),
  update: async (projectId: string, id: string, data: Partial<GatePolicy>) => mapGate(await api.patch<any>(`/projects/${projectId}/gates/${id}`, { name: data.name, description: data.description, alpha: data.alpha, targetPower: (data as any).target_power ?? (data as any).targetPower, metrics: (data.metrics || []).map((m: any) => ({ name: m.name, binary: m.binary, tolerance: m.tolerance, higherIsBetter: m.higher_is_better ?? m.higherIsBetter })) })),
  disable: (projectId: string, id: string) => api.post(`/projects/${projectId}/gates/${id}/disable`, {}),
  enable: (projectId: string, id: string) => api.post(`/projects/${projectId}/gates/${id}/enable`, {}),
};

// Alerts
export const alertsApi = {
  list: async (projectId: string, acknowledged?: boolean, page = 1, size = 20, severity: string[] = [], from?: string, to?: string) => {
    const params = new URLSearchParams({ page: String(page - 1), size: String(size) });
    if (acknowledged !== undefined) params.set("acknowledged", String(acknowledged));
    if (severity.length) params.set("severity", severity.join(","));
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/alerts?${params.toString()}`), page, size); return { ...p, items: p.items.map(mapAlert) };
  },
  get: async (projectId: string, id: string) => mapAlert(await api.get<any>(`/projects/${projectId}/alerts/${id}`)),
  acknowledge: (projectId: string, id: string) => api.post(`/projects/${projectId}/alerts/${id}/acknowledge`, {}),
};

// Trends
export const trendsApi = {
  list: async (projectId: string, metricName?: string, page = 1, size = 50, from?: string, to?: string) => {
    const params = new URLSearchParams({ page: String(page - 1), size: String(size) });
    if (metricName) params.set("metricName", metricName);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const p = await toPage<any>(await api.get<any>(`/projects/${projectId}/trends?${params.toString()}`), page, size); return { ...p, items: p.items.map(mapTrend) };
  },
  metrics: async (projectId: string): Promise<TrendMetric[]> => (await api.get<any[]>(`/projects/${projectId}/trends/metrics`)).map((metric) => ({
    name: String(metric.name ?? metric.metricName ?? ""),
    unit: typeof metric.unit === "string" ? metric.unit : null,
    higher_is_better: typeof metric.higherIsBetter === "boolean" ? metric.higherIsBetter : null,
    definition: typeof metric.definition === "string" ? metric.definition : "Metric metadata unavailable.",
  })),
};

// React Query Hooks
export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: projectsApi.list,
  });
}

export function useDataset(projectId: string, id: string) {
  return useQuery({
    queryKey: ["datasets", projectId, id],
    queryFn: () => datasetsApi.get(projectId, id),
    enabled: !!projectId && !!id,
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

export function useAllDatasetVersions(projectId: string) {
  return useQuery({
    queryKey: ["allDatasetVersions", projectId],
    queryFn: async () => {
      const datasetsResponse = await datasetsApi.list(projectId, 1, 100);
      const allVersions: DatasetVersion[] = [];
      for (const dataset of datasetsResponse.items) {
        const versionsResponse = await datasetsApi.versions(projectId, dataset.id, 1, 100);
        allVersions.push(...versionsResponse.items.map(v => ({ ...v, dataset_name: dataset.name, dataset_id: dataset.id })));
      }
      return allVersions;
    },
    enabled: !!projectId,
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
    enabled: !!projectId && !!datasetId && Number.isInteger(version) && version > 0,
  });
}

export function useLockDatasetVersion(projectId: string, datasetId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (version: number) => datasetsApi.lockVersion(projectId, datasetId, version),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["datasetVersions", projectId, datasetId] }),
  });
}

export function usePrompts(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["prompts", projectId, page, size],
    queryFn: () => promptsApi.list(projectId, page, size),
    enabled: !!projectId,
  });
}

export function usePrompt(projectId: string, promptId: string) {
  return useQuery({
    queryKey: ["prompt", projectId, promptId],
    queryFn: () => promptsApi.get(projectId, promptId),
    enabled: !!projectId && !!promptId,
  });
}

export function usePromptLineage(projectId: string, promptId: string, page = 1, size = 20) {
  return useQuery({ queryKey: ["promptLineage", projectId, promptId, page, size], queryFn: () => promptsApi.lineage(projectId, promptId, page, size), enabled: !!projectId && !!promptId });
}

export function useCreatePromptVersion(projectId: string, promptId: string) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: (data: { template: string; description: string }) => promptsApi.createVersion(projectId, promptId, data.template, data.description), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["prompts", projectId] }); queryClient.invalidateQueries({ queryKey: ["promptLineage", projectId] }); } });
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
    mutationFn: (data: { name: string; provider: string; model: string; parameters: Record<string, any>; apiKey?: string }) => modelsApi.create(projectId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["models", projectId] }),
  });
}

export function useTestModelConnection(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (modelId: string) => modelsApi.test(projectId, modelId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["models", projectId] }),
  });
}

export function useUpdateModel(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => modelsApi.update(projectId, id, data),
    onSuccess: (_data, variables) => { queryClient.invalidateQueries({ queryKey: ["models", projectId] }); queryClient.invalidateQueries({ queryKey: ["models", projectId, variables.id] }); },
  });
}

export function useDeleteModel(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => modelsApi.delete(projectId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["models", projectId] }),
  });
}

export function useModel(projectId: string, modelId: string) {
  return useQuery({
    queryKey: ["models", projectId, modelId],
    queryFn: () => modelsApi.get(projectId, modelId),
    enabled: !!projectId && !!modelId,
  });
}

export function useRuns(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["runs", projectId, page, size],
    queryFn: () => runsApi.list(projectId, page, size),
    enabled: !!projectId,
    refetchOnMount: "always",
  });
}

export function useRun(projectId: string, runId: string, watchPending = false) {
  return useQuery({
    queryKey: ["runs", projectId, runId],
    queryFn: () => runsApi.get(projectId, runId),
    enabled: !!projectId && !!runId,
    refetchInterval: (query) => { const status = query.state.data?.status; return status === "RUNNING" || status === "QUEUED" || watchPending && status === "PENDING" ? 3000 : false; },
  });
}

export function useRunSnapshot(projectId: string, runId: string, enabled: boolean) {
  return useQuery({ queryKey: ["runSnapshot", projectId, runId], queryFn: () => runsApi.snapshot(projectId, runId), enabled: !!projectId && !!runId && enabled, retry: false });
}

export function useRunItems(projectId: string, runId: string, page = 1, size = 50, sort = "datasetItemId,asc") {
  return useQuery({
    queryKey: ["runItems", projectId, runId, page, size, sort],
    queryFn: () => runsApi.items(projectId, runId, page, size, sort),
    enabled: !!projectId && !!runId,
  });
}

export function useExecuteRun(projectId: string, runId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => runsApi.execute(projectId, runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["runs", projectId, runId] });
      queryClient.invalidateQueries({ queryKey: ["runItems", projectId, runId] });
      queryClient.invalidateQueries({ queryKey: ["runs", projectId] });
    },
  });
}

export function useCancelRun(projectId: string, runId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => runsApi.cancel(projectId, runId),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["runs", projectId, runId] }); queryClient.invalidateQueries({ queryKey: ["runs", projectId] }); },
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

export function useComparisonEvidence(projectId: string, comparisonId: string, metricName: string, page = 1, size = 10) {
  return useQuery({
    queryKey: ["comparisonEvidence", projectId, comparisonId, metricName, page, size],
    queryFn: () => comparisonsApi.evidence(projectId, comparisonId, metricName, page, size),
    enabled: !!projectId && !!comparisonId && !!metricName,
  });
}

export function useGates(projectId: string, page = 1, size = 20) {
  return useQuery({
    queryKey: ["gates", projectId, page, size],
    queryFn: () => gatesApi.list(projectId, page, size),
    enabled: !!projectId,
  });
}

export function useGate(projectId: string, gateId: string) {
  return useQuery({ queryKey: ["gates", projectId, gateId], queryFn: () => gatesApi.get(projectId, gateId), enabled: !!projectId && !!gateId });
}

export function useCreateGate(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description: string; alpha: number; target_power: number; metrics: MetricGateConfig[] }) => gatesApi.create(projectId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gates", projectId] }),
  });
}

export function useUpdateGate(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { id: string; name: string; description: string; alpha: number; target_power: number; metrics: MetricGateConfig[] }) => gatesApi.update(projectId, data.id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gates", projectId] }),
  });
}

export function useDisableGate(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gatesApi.disable(projectId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gates", projectId] }),
  });
}

export function useEnableGate(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => gatesApi.enable(projectId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["gates", projectId] }),
  });
}

export function useAlerts(projectId: string, acknowledged?: boolean, page = 1, size = 20, severity: string[] = [], from?: string, to?: string) {
  return useQuery({
    queryKey: ["alerts", projectId, acknowledged, page, size, severity.join(","), from, to],
    queryFn: () => alertsApi.list(projectId, acknowledged, page, size, severity, from, to),
    enabled: !!projectId,
  });
}

export function useAlert(projectId: string, id: string) {
  return useQuery({
    queryKey: ["alert", projectId, id],
    queryFn: () => alertsApi.get(projectId, id),
    enabled: !!projectId && !!id,
  });
}

export function useAcknowledgeAlert(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => alertsApi.acknowledge(projectId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts", projectId] });
      queryClient.invalidateQueries({ queryKey: ["alert", projectId] });
    },
  });
}

export function useTrends(projectId: string, metricName?: string, page = 1, size = 50, from?: string, to?: string) {
  return useQuery({
    queryKey: ["trends", projectId, metricName, page, size, from, to],
    queryFn: () => trendsApi.list(projectId, metricName, page, size, from, to),
    enabled: !!projectId,
  });
}

export function useTrendMetrics(projectId: string) {
  return useQuery({
    queryKey: ["trendMetrics", projectId],
    queryFn: () => trendsApi.metrics(projectId),
    enabled: !!projectId,
  });
}

export function useProjectMembers(projectId: string) {
  return useQuery({
    queryKey: ["projectMembers", projectId],
    queryFn: () => projectsApi.members(projectId),
    enabled: !!projectId,
  });
}

export function useAddMember(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { email: string; role: string }) => projectsApi.addMember(projectId, data.email, data.role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projectMembers", projectId] }),
  });
}

export function useRemoveMember(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => projectsApi.removeMember(projectId, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projectMembers", projectId] }),
  });
}

export function useUpdateMemberRole(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { userId: string; role: string }) => projectsApi.updateMemberRole(projectId, data.userId, data.role),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projectMembers", projectId] }),
  });
}

export function useUpdateProject(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; description: string }) => projectsApi.update(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["projects", projectId] });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => projectsApi.delete(projectId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });
}
