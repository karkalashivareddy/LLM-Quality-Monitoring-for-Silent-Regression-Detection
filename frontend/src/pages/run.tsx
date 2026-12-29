"use client";

import { useEffect, useRef, useState } from "react";
import { CreateRunWizard } from "@/components/create-run-wizard";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, CircleCheck, CircleSlash, Clock3, FlaskConical, Loader2, Play, Square, TriangleAlert } from "lucide-react";
import { useRuns, useRun, useRunSnapshot, useRunItems, useExecuteRun, useCancelRun, useCreateRun } from "@/api/hooks";
import type { EvalRun } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

const terminal = new Set(["COMPLETED", "FAILED", "CANCELLED"]);
function date(value?: string) { return value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleString() : "Unavailable"; }
function statusLabel(value: string) { return value === "COMPLETED" ? "Completed" : value === "RUNNING" ? "Running" : value === "QUEUED" ? "Queued" : value === "FAILED" ? "Failed" : value === "CANCELLED" ? "Cancelled" : value === "PENDING" ? "Pending" : value || "Unavailable"; }
function Status({ value }: { value: string }) {
  const Icon = value === "COMPLETED" ? CircleCheck : value === "FAILED" ? TriangleAlert : value === "CANCELLED" ? CircleSlash : value === "RUNNING" ? Loader2 : Clock3;
  return <span className={`atlas-eval-status atlas-eval-status--${value.toLowerCase()}`}><Icon className={value === "RUNNING" ? "motion-safe:animate-spin" : ""} aria-hidden="true" />{statusLabel(value)}</span>;
}
function ProgressNote({ run }: { run: EvalRun }) {
  const hasTotal = run.total_items > 0;
  const done = run.completed_items + run.failed_items;
  return <div className="atlas-eval-progress"><span>{hasTotal ? `${done} of ${run.total_items} processed` : "Item total unavailable"}</span>{hasTotal ? <Progress aria-label={`Processed ${done} of ${run.total_items} items`} value={Math.min(100, done / run.total_items * 100)} /> : <span className={`atlas-eval-progress__indeterminate ${run.status === "RUNNING" ? "atlas-eval-progress__indeterminate--active" : ""}`} aria-label="Progress not available" />}</div>;
}

export function RunListPage() {
  const { projectId = "" } = useParams<{ projectId: string }>();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [wizardOpen, setWizardOpen] = useState(false);
  const { data, isLoading, error, refetch } = useRuns(projectId, page, 20);
  const create = useCreateRun(projectId);
  const navigate = useNavigate();
  const filtered = (data?.items ?? []).filter(run => `${run.id} ${run.dataset_version_id} ${run.prompt_version_id} ${run.model_config_id} ${run.status}`.toLowerCase().includes(filter.toLowerCase()));
  return <div className="atlas-eval-page">
    <header className="atlas-eval-masthead"><div className="atlas-eval-masthead__copy"><h1>Evaluations</h1><p>Run one recorded dataset, prompt and model configuration at a time.</p><Button onClick={() => setWizardOpen(true)}><FlaskConical className="h-4 w-4" /> New Evaluation</Button></div><div className="atlas-eval-masthead__art" aria-hidden="true"><img src="/art/evaluation-bench.svg" alt=""/><span className="atlas-eval-masthead__light"/></div></header>
    <section className="atlas-eval-collection" aria-label="Evaluation runs">
      {isLoading ? <div className="atlas-eval-state" role="status"><Loader2 className="h-5 w-5 animate-spin"/> Loading evaluations…</div>
      : error ? <div className="atlas-eval-state" role="alert"><h2>Evaluations could not be loaded</h2><p>Check the service or your project access, then retry.</p><Button variant="outline" onClick={() => void refetch()}>Retry evaluations</Button></div>
      : !data?.items.length ? <div className="atlas-eval-empty"><div className="atlas-eval-empty__icon" aria-hidden="true"><FlaskConical/></div><div><h2>No evaluations recorded</h2><p>Choose a dataset version, prompt record and model configuration to create the first run. You can start execution after the run is created.</p><nav aria-label="Evaluation prerequisites"><Link to={`/projects/${projectId}/datasets`}>Datasets</Link><Link to={`/projects/${projectId}/prompts`}>Prompts</Link><Link to={`/projects/${projectId}/models`}>Models</Link></nav></div></div>
      : <><div className="atlas-eval-collection__heading"><h2>Recorded runs</h2><span>{data.total} in this project</span></div>{data.items.length > 5 && <label className="atlas-eval-filter">Filter this page<Input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Run ID, selection or status" /></label>}{filtered.length ? <div className="atlas-eval-records">{filtered.map(run => <Link className="atlas-eval-record" key={run.id} to={`/projects/${projectId}/runs/${run.id}`}><span className="atlas-eval-record__main"><Status value={run.status}/><strong title={run.id}>{run.id}</strong><small>{date(run.created_at)}</small></span><span className="atlas-eval-record__refs"><span title={run.dataset_version_id}>Dataset version <b>{run.dataset_version_id}</b></span><span title={run.prompt_version_id}>Prompt <b>{run.prompt_version_id}</b></span><span title={run.model_config_id}>Model <b>{run.model_config_id}</b></span></span><ProgressNote run={run}/><ArrowRight className="atlas-eval-record__arrow" aria-hidden="true"/></Link>)}</div> : <p className="atlas-eval-filter-empty">No runs on this page match the filter.</p>}{data.pages > 1 && <div className="atlas-eval-pagination"><span>Page {data.page} of {data.pages}</span><div><Button variant="outline" size="sm" aria-label="Previous evaluation page" disabled={page <= 1} onClick={() => setPage(p => p-1)}><ChevronLeft/></Button><Button variant="outline" size="sm" aria-label="Next evaluation page" disabled={page >= data.pages} onClick={() => setPage(p => p+1)}><ChevronRight/></Button></div></div>}</>}
    </section>
    {wizardOpen && <CreateRunWizard projectId={projectId} onClose={() => setWizardOpen(false)} onCreate={async selection => { const run = await create.mutateAsync(selection); setWizardOpen(false); navigate(`/projects/${projectId}/runs/${run.id}`); }} />}
  </div>;
}

export function RunPage() {
  const { projectId = "", runId = "" } = useParams<{ projectId: string; runId: string }>();
  const [watchPending, setWatchPending] = useState(false);
  const [itemPage, setItemPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const { data: run, isLoading, error, refetch } = useRun(projectId, runId, watchPending);
  const items = useRunItems(projectId, runId, itemPage, 50);
  const snapshot = useRunSnapshot(projectId, runId, !!run && run.status !== "PENDING");
  const previousEvidence = useRef<string | null>(null);
  const execute = useExecuteRun(projectId, runId);
  const cancel = useCancelRun(projectId, runId);
  useEffect(() => { if (run && terminal.has(run.status)) setWatchPending(false); }, [run?.status]);
  useEffect(() => { if (!run) return; const signature = `${run.status}:${run.completed_items}:${run.failed_items}`; if (previousEvidence.current !== null && previousEvidence.current !== signature) void items.refetch(); previousEvidence.current = signature; }, [run?.completed_items, run?.failed_items, run?.status]);
  const start = async () => { if (execute.isPending) return; setActionError(""); try { await execute.mutateAsync(); setWatchPending(true); void refetch(); } catch { setActionError("Execution could not start. Check the dataset version and provider configuration, then retry."); } };
  const stop = async () => { if (cancel.isPending) return; setActionError(""); try { await cancel.mutateAsync(); void refetch(); } catch { setActionError("Cancellation could not be confirmed. Refresh the run status before retrying."); } };
  if (isLoading) return <div className="atlas-eval-state" role="status"><Loader2 className="h-5 w-5 animate-spin"/> Loading evaluation…</div>;
  if (error || !run) return <div className="atlas-eval-state" role="alert"><h1>Evaluation unavailable</h1><p>This run could not be found in the current project, or the service is unavailable.</p><div><Button variant="outline" onClick={() => void refetch()}>Retry</Button><Link to={`/projects/${projectId}/runs`}>Back to evaluations</Link></div></div>;
  return <div className="atlas-eval-detail"><header className="atlas-eval-detail__masthead"><div><Link to={`/projects/${projectId}/runs`} className="atlas-eval-back"><ArrowLeft className="h-4 w-4"/> Back to evaluations</Link><h1>Evaluation record</h1><p title={run.id}>{run.id}</p></div><div className="atlas-eval-detail__art" aria-hidden="true"><img src="/art/evaluation-bench.svg" alt=""/></div></header>
    <section className="atlas-eval-dossier"><div className="atlas-eval-dossier__heading"><Status value={run.status}/><span>Created {date(run.created_at)}</span></div><div className="atlas-eval-dossier__refs"><div><small>Dataset version</small><strong title={run.dataset_version_id}>{run.dataset_version_id}</strong></div><div><small>Prompt record</small><Link to={`/projects/${projectId}/prompts/${run.prompt_version_id}`} title={run.prompt_version_id}>{run.prompt_version_id}</Link></div><div><small>Model configuration</small><Link to={`/projects/${projectId}/models/${run.model_config_id}`} title={run.model_config_id}>{run.model_config_id}</Link></div></div><div className="atlas-eval-dossier__counts"><span>{run.total_items > 0 ? `${run.total_items} total` : "Total unavailable"}</span><span>{run.completed_items} completed</span><span>{run.failed_items} failed</span></div><ProgressNote run={run}/><p className="atlas-eval-dossier__note">Execution status does not indicate model quality or a quality-gate decision.</p>{snapshot.data?.modelConfigSnapshot && <details className="atlas-eval-snapshot"><summary>Execution snapshot</summary><dl><div><dt>Provider</dt><dd>{snapshot.data.modelConfigSnapshot.provider || "Unavailable"}</dd></div><div><dt>Model</dt><dd>{snapshot.data.modelConfigSnapshot.model || "Unavailable"}</dd></div>{Object.entries(snapshot.data.modelConfigSnapshot.parameters ?? {}).filter(([key]) => !/key|secret|password/i.test(key)).map(([key,value]) => <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{String(value)}</dd></div>)}{snapshot.data.metricDefinitions?.length ? <div><dt>Recorded metrics</dt><dd>{snapshot.data.metricDefinitions.map(metric => metric.name).join(", ")}</dd></div> : null}</dl></details>}</section>
    <div className="atlas-eval-detail__actions">{(run.status === "PENDING" || run.status === "QUEUED") && <Button onClick={() => void start()} disabled={execute.isPending}><Play className="h-4 w-4"/>{execute.isPending ? "Starting…" : "Execute run"}</Button>}{run.status === "RUNNING" && <Button variant="outline" onClick={() => void stop()} disabled={cancel.isPending}><Square className="h-4 w-4"/>{cancel.isPending ? "Cancelling…" : "Cancel run"}</Button>}{run.status === "FAILED" && <span>Execution failed. Review recorded items; a new run is required to retry.</span>}{actionError && <p role="alert">{actionError}</p>}</div>
    <section className="atlas-eval-items"><div className="atlas-eval-items__heading"><h2>Recorded items</h2><span>{items.data?.total ?? "—"} available</span></div>{items.isLoading ? <p role="status">Loading item evidence…</p> : items.error ? <div role="alert"><p>Item evidence could not be loaded.</p><Button variant="outline" onClick={() => void items.refetch()}>Retry items</Button></div> : !items.data?.items.length ? <p>No item evidence has been recorded for this run.</p> : <div className="atlas-eval-items__list">{items.data.items.map(item => <div className="atlas-eval-item" key={item.id}><button type="button" aria-expanded={expanded === item.id} onClick={() => setExpanded(current => current === item.id ? null : item.id)}><span><Status value={item.status}/><strong title={item.dataset_item_id}>{item.dataset_item_id || item.id}</strong></span><span>{item.scores.length ? `${item.scores.length} recorded metric${item.scores.length === 1 ? "" : "s"}` : "No scores"}<ChevronRight className={expanded === item.id ? "is-open" : ""}/></span></button>{expanded === item.id && <div className="atlas-eval-item__body"><div><h3>Input</h3><pre>{item.input || "Unavailable"}</pre></div><div><h3>Output</h3><pre>{item.output || "No output recorded"}</pre></div><div><h3>Expected output</h3><pre>{item.expected_output || "Not provided"}</pre></div>{item.rubric && <div><h3>Rubric</h3><pre>{item.rubric}</pre></div>}<div><h3>Recorded scores</h3>{item.scores.length ? <dl>{item.scores.map(score => <div key={score.name}><dt>{score.name}</dt><dd>{score.value}</dd></div>)}</dl> : <p>No metric scores recorded.</p>}{item.status === "COMPLETED" && <p>{item.latency_ms} ms · {item.token_count} tokens</p>}</div></div>}</div>)}</div>}{items.data && items.data.pages > 1 && <div className="atlas-eval-pagination"><span>Page {items.data.page} of {items.data.pages}</span><div><Button variant="outline" size="sm" aria-label="Previous item page" disabled={itemPage <= 1} onClick={() => setItemPage(p => p-1)}><ChevronLeft/></Button><Button variant="outline" size="sm" aria-label="Next item page" disabled={itemPage >= items.data.pages} onClick={() => setItemPage(p => p+1)}><ChevronRight/></Button></div></div>}</section>
  </div>;
}
