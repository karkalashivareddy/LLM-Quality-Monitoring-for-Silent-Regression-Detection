"use client";

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, Pencil, SlidersHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import type { ModelConfig } from "@/api/hooks";
import { useTestModelConnection, useUpdateModel, useDeleteModel } from "@/api/hooks";
import { ModelDialog } from "./model-dialog";

export function ModelDetail({ model, projectId }: { model: ModelConfig; projectId: string }) {
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; latency?: number } | null>(null);
  const test = useTestModelConnection(projectId);
  const update = useUpdateModel(projectId);
  const remove = useDeleteModel(projectId);
  const listPath = `/projects/${projectId}/models`;
  async function runTest() {
    if (test.isPending) return;
    setTestResult(null);
    try {
      const result = await test.mutateAsync(model.id);
      setTestResult({ success: result.success, message: result.success ? "The connection test returned successfully." : result.error?.includes("disabled") ? "Live external provider checks are unavailable in this server build." : "The connection test failed. Check the configuration and retry.", latency: result.success ? result.latency_ms : undefined });
    } catch (error) { const status = (error as { status?: number }).status; setTestResult({ success: false, message: status === 429 ? "The test is rate limited. Try again later." : status === 408 || status === 504 ? "The test timed out. Try again later." : "The connection test could not complete. Check the service and retry." }); }
  }
  async function deleteModel() {
    if (remove.isPending) return;
    setDeleteError("");
    try { await remove.mutateAsync(model.id); navigate(listPath); }
    catch { setDeleteError("This model could not be deleted. It may be in use or the service is unavailable."); }
  }
  const params = Object.entries(model.parameters ?? {}).filter(([key]) => !/key|secret|token|password/i.test(key));
  return <div className="atlas-model-detail">
    <header className="atlas-model-detail__masthead"><div><Link className="atlas-model-back" to={listPath}><ArrowLeft className="h-4 w-4" /> Back to models</Link><h1>{model.name}</h1><p>{model.provider} · <span title={model.model}>{model.model}</span></p></div><div className="atlas-model-detail__art" aria-hidden="true"><img src="/art/model-optical-bench.svg" alt="" /><span /></div></header>
    <div className="atlas-model-detail__actions"><Button variant="outline" onClick={() => setEditOpen(true)}><Pencil className="h-4 w-4" /> Edit configuration</Button><Button variant="outline" onClick={() => setDeleteOpen(true)}><Trash2 className="h-4 w-4" /> Delete model</Button></div>
    <div className="atlas-model-detail__grid"><section className="atlas-model-dossier"><h2><SlidersHorizontal /> Configuration</h2><dl><div><dt>Provider</dt><dd>{model.provider}</dd></div><div><dt>Model identifier</dt><dd>{model.model}</dd></div>{model.created_at && !Number.isNaN(Date.parse(model.created_at)) && <div><dt>Created</dt><dd>{new Date(model.created_at).toLocaleDateString()}</dd></div>}{params.map(([key,value]) => <div key={key}><dt>{key.replaceAll('_',' ')}</dt><dd>{String(value)}</dd></div>)}</dl><div className="atlas-model-secret-note"><KeyRound className="h-4 w-4" /><p>Credentials are write-only. To replace a key, use Edit configuration and enter a new value. The stored key cannot be viewed or copied.</p></div></section>
    <section className={`atlas-model-test atlas-model-test--${test.isPending ? 'pending' : testResult?.success ? 'success' : testResult ? 'failure' : 'idle'}`}><div className="atlas-model-test__instrument" aria-hidden="true"><span className="atlas-model-test__lens" /><span className="atlas-model-test__reticle" /></div><h2>Connection test</h2><p>{test.isPending ? 'Testing the configured connection…' : testResult ? testResult.message : 'No connection test in this session. A saved configuration does not establish provider availability.'}</p>{testResult && <p className="atlas-model-test__result" role="status">{testResult.success ? <CheckCircle2 /> : <AlertCircle />}{testResult.success ? 'Test succeeded' : 'Test failed'}{testResult.latency != null ? ` · ${testResult.latency} ms` : ''}</p>}<Button onClick={() => void runTest()} disabled={test.isPending}>{test.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{test.isPending ? 'Testing…' : 'Test connection'}</Button><small>{model.provider === 'mock' ? 'Local mock provider only; no external provider call.' : 'This server build does not perform live external provider checks.'}</small></section></div>
    <ModelDialog open={editOpen} onOpenChange={setEditOpen} editingModel={model} onSubmit={async () => {}} onUpdate={async (id,data) => { await update.mutateAsync({ id, data }); setTestResult(null); }} />
    <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}><DialogContent className="atlas-model-delete"><DialogHeader><DialogTitle>Delete {model.name}?</DialogTitle><DialogDescription>Evaluations may refer to this configuration. Deletion may be blocked when the model is in use. This action cannot be undone.</DialogDescription></DialogHeader>{deleteError && <p role="alert" className="text-destructive text-sm">{deleteError}</p>}<DialogFooter><Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={remove.isPending}>Cancel</Button><Button variant="destructive" onClick={() => void deleteModel()} disabled={remove.isPending}>{remove.isPending ? 'Deleting…' : 'Delete model'}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
