"use client";

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Loader2, Plus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useModels, useCreateModel } from "@/api/hooks";
import { ModelDialog } from "./model-dialog";

export function ModelList({ projectId, pageSize = 20 }: { projectId: string; pageSize?: number }) {
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data, isLoading, error, refetch } = useModels(projectId, page, pageSize);
  const createModel = useCreateModel(projectId);
  const models = data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / pageSize));
  const add = () => setDialogOpen(true);
  return <div className="atlas-models-page">
    <header className="atlas-models-masthead">
      <div className="atlas-models-masthead__copy"><h1>Models</h1><p>Configure the model endpoints used in paired evaluations.</p><Button onClick={add}><Plus className="h-4 w-4" /> Add Model</Button></div>
      <div className="atlas-optical-scene" aria-hidden="true"><img src="/art/model-optical-bench.svg" alt="" /><span className="atlas-optical-scene__glass" /><span className="atlas-optical-scene__light" /></div>
    </header>
    <section className="atlas-model-collection" aria-label="Model configurations">
      {isLoading ? <div className="atlas-model-state" role="status"><Loader2 className="h-5 w-5 animate-spin" /> Loading models…</div>
      : error ? <div className="atlas-model-state" role="alert"><h2>Models could not be loaded</h2><p>Check the service or your project access, then retry.</p><Button variant="outline" onClick={() => void refetch()}>Retry models</Button></div>
      : models.length === 0 ? <div className="atlas-model-empty"><div className="atlas-model-empty__lens" aria-hidden="true"><SlidersHorizontal /></div><div><h2>No models configured</h2><p>Add a model configuration before creating a paired evaluation. A configuration alone does not confirm provider availability.</p></div></div>
      : <><div className="atlas-model-collection__heading"><h2>Configured models</h2><p>{data?.total} in this project</p></div><div className="atlas-model-records">{models.map((model) => <Link key={model.id} className="atlas-model-record" to={`/projects/${projectId}/models/${model.id}`}>
        <span className="atlas-model-record__icon" aria-hidden="true"><SlidersHorizontal /></span><span className="atlas-model-record__identity"><strong>{model.name}</strong><span title={model.model}>{model.model}</span></span><span className="atlas-model-record__provider">{model.provider}</span><span className="atlas-model-record__note">Connection not verified</span><ArrowRight className="atlas-model-record__arrow" aria-hidden="true" />
      </Link>)}</div></>}
      {totalPages > 1 && <div className="atlas-model-pagination"><span>Page {page} of {totalPages}</span><div><Button variant="outline" size="sm" aria-label="Previous model page" onClick={() => setPage(p => Math.max(1,p-1))} disabled={page <= 1}><ChevronLeft /></Button><Button variant="outline" size="sm" aria-label="Next model page" onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page >= totalPages}><ChevronRight /></Button></div></div>}
    </section>
    <ModelDialog open={dialogOpen} onOpenChange={setDialogOpen} onSubmit={async data => { await createModel.mutateAsync(data); }} />
  </div>;
}
