import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useDatasets, useDatasetVersions, useModels, usePrompts, type Dataset, type DatasetVersion, type ModelConfig, type PromptVersion } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export type RunSelection = { dataset_version_id: string; prompt_version_id: string; model_config_id: string };
const steps = ["Dataset version", "Prompt record", "Model configuration", "Review"];

export function CreateRunWizard({ projectId, onClose, onCreate }: { projectId: string; onClose: () => void; onCreate: (selection: RunSelection) => Promise<void> }) {
  const [step, setStep] = useState(0);
  const [selection, setSelection] = useState<RunSelection>({ dataset_version_id: "", prompt_version_id: "", model_config_id: "" });
  const [datasetPage, setDatasetPage] = useState(1);
  const [versionPage, setVersionPage] = useState(1);
  const [promptPage, setPromptPage] = useState(1);
  const [modelPage, setModelPage] = useState(1);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [version, setVersion] = useState<DatasetVersion | null>(null);
  const [prompt, setPrompt] = useState<PromptVersion | null>(null);
  const [model, setModel] = useState<ModelConfig | null>(null);
  const [filter, setFilter] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const datasets = useDatasets(projectId, datasetPage, 20);
  const versions = useDatasetVersions(projectId, dataset?.id ?? "", versionPage, 20);
  const prompts = usePrompts(projectId, promptPage, 20);
  const models = useModels(projectId, modelPage, 20);
  const currentQuery = step === 0 ? dataset ? versions : datasets : step === 1 ? prompts : models;
  const currentValid = step === 0 ? !!version && version.item_count > 0 : step === 1 ? !!prompt : step === 2 ? !!model : !!version && !!prompt && !!model;
  const go = (next: number) => { setFilter(""); setError(""); setStep(next); };
  const selectDataset = (id: string) => {
    const candidate = datasets.data?.items.find((item) => item.id === id) ?? (dataset?.id === id ? dataset : null);
    setDataset(candidate);
    setVersion(null);
    setSelection((current) => ({ ...current, dataset_version_id: "" }));
    setVersionPage(1);
  };
  const submit = async () => {
    if (pending || !currentValid) return;
    setPending(true); setError("");
    try { await onCreate(selection); }
    catch { setError("The evaluation could not be created. Check project access and selections, then retry."); }
    finally { setPending(false); }
  };
  const datasetOptions = dataset && !datasets.data?.items.some((item) => item.id === dataset.id) ? [dataset, ...(datasets.data?.items ?? [])] : datasets.data?.items ?? [];
  const source = step === 0 ? versions.data?.items ?? [] : step === 1 ? prompts.data?.items ?? [] : models.data?.items ?? [];
  const shown = source.filter((item) => `${item.id} ${"name" in item ? item.name : "version" in item ? item.version : ""}`.toLowerCase().includes(filter.toLowerCase()));
  const pageNumber = step === 0 ? versionPage : step === 1 ? promptPage : modelPage;
  const pageCount = step === 0 ? versions.data?.pages ?? 1 : step === 1 ? prompts.data?.pages ?? 1 : models.data?.pages ?? 1;
  const changePage = (next: number) => { if (step === 0) setVersionPage(next); else if (step === 1) setPromptPage(next); else setModelPage(next); setFilter(""); };
  return <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
    <DialogContent className="atlas-eval-wizard max-h-[90vh] max-w-2xl overflow-y-auto">
      <DialogHeader><DialogTitle>New Evaluation</DialogTitle><DialogDescription>Select one dataset version, prompt record and model. Create the run before executing it.</DialogDescription></DialogHeader>
      <ol className="atlas-eval-steps" aria-label="Evaluation setup steps">{steps.map((title, index) => <li key={title} className={index === step ? "is-current" : index < step ? "is-complete" : ""} aria-current={index === step ? "step" : undefined}><span>{index < step ? <Check /> : index + 1}</span><small>{title}</small></li>)}</ol>
      {step < 3 ? <section className="atlas-eval-wizard__step" aria-label={steps[step]}>
        <h3>{steps[step]}</h3>
        {step === 0 && <div className="space-y-2">
          <label htmlFor="run-dataset-choice" className="block text-sm font-medium">Dataset</label>
          <select id="run-dataset-choice" className="h-10 w-full border border-border bg-surface px-2 text-sm" value={dataset?.id ?? ""} onChange={(event) => selectDataset(event.target.value)}>
            <option value="">Choose a dataset</option>{datasetOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {(datasets.data?.pages ?? 1) > 1 && <nav aria-label="Dataset pages" className="flex items-center justify-end gap-2 text-xs"><Button variant="outline" size="sm" disabled={datasetPage <= 1 || datasets.isLoading} onClick={() => setDatasetPage((value) => value - 1)}>Previous datasets</Button><span>Page {datasetPage} of {datasets.data?.pages}</span><Button variant="outline" size="sm" disabled={datasetPage >= (datasets.data?.pages ?? 1) || datasets.isLoading} onClick={() => setDatasetPage((value) => value + 1)}>Next datasets</Button></nav>}
        </div>}
        {currentQuery.isLoading ? <p role="status">Loading available records…</p> : currentQuery.isError ? <div role="alert"><p>Records could not be loaded.</p><Button variant="outline" onClick={() => void currentQuery.refetch()}>Retry</Button></div> : step === 0 && !dataset ? <p>Choose a dataset to inspect its versions.</p> : !source.length ? <div className="atlas-eval-wizard__missing"><p>{step === 0 ? "Create a dataset version with items first." : step === 1 ? "Create a prompt record first." : "Configure a model first."}</p><Link to={`/projects/${projectId}/${step === 0 ? "datasets" : step === 1 ? "prompts" : "models"}`} onClick={onClose}>Go to {step === 0 ? "datasets" : step === 1 ? "prompts" : "models"}</Link></div> : <>
          {source.length > 6 && <label className="atlas-eval-filter">Filter this page<Input value={filter} onChange={(event) => setFilter(event.target.value)} /></label>}
          <div className="atlas-eval-choices">{shown.map((item) => {
            if (step === 0) { const choice = item as DatasetVersion; return <button key={choice.id} type="button" disabled={choice.item_count < 1} aria-pressed={selection.dataset_version_id === choice.id} onClick={() => { setVersion(choice); setSelection((current) => ({ ...current, dataset_version_id: choice.id })); }}><strong>{dataset?.name} · version {choice.version}</strong><span>{choice.item_count} items · {choice.id}</span>{choice.item_count < 1 && <em>No items available</em>}</button>; }
            if (step === 1) { const choice = item as PromptVersion; return <button key={choice.id} type="button" aria-pressed={selection.prompt_version_id === choice.id} onClick={() => { setPrompt(choice); setSelection((current) => ({ ...current, prompt_version_id: choice.id })); }}><strong>{choice.name} · version {choice.version}</strong><span>{choice.id}</span></button>; }
            const choice = item as ModelConfig; return <button key={choice.id} type="button" aria-pressed={selection.model_config_id === choice.id} onClick={() => { setModel(choice); setSelection((current) => ({ ...current, model_config_id: choice.id })); }}><strong>{choice.name} · {choice.provider}</strong><span>{choice.model} · {choice.id}</span></button>;
          })}{!shown.length && <p>No choices on this page match the filter.</p>}</div>
          {pageCount > 1 && <nav aria-label={`${steps[step]} pages`} className="flex items-center justify-end gap-2 text-xs"><Button variant="outline" size="sm" disabled={pageNumber <= 1 || currentQuery.isLoading} onClick={() => changePage(pageNumber - 1)}>Previous page</Button><span>Page {pageNumber} of {pageCount}</span><Button variant="outline" size="sm" disabled={pageNumber >= pageCount || currentQuery.isLoading} onClick={() => changePage(pageNumber + 1)}>Next page</Button></nav>}
          {(version || prompt || model) && <p className="text-xs text-muted-foreground">Selected records remain available while browsing pages.</p>}
        </>}
      </section> : <section className="atlas-eval-wizard__review"><h3>Review the run</h3><p>This creates one run. Execution starts from its detail page.</p><dl><div><dt>Dataset version</dt><dd>{dataset?.name} · version {version?.version} · {version?.item_count} items</dd></div><div><dt>Prompt record</dt><dd>{prompt?.name} · version {prompt?.version}</dd></div><div><dt>Model</dt><dd>{model?.name} · {model?.provider} · {model?.model}</dd></div></dl></section>}
      {error && <p className="atlas-eval-wizard__error" role="alert">{error}</p>}
      <DialogFooter className="atlas-eval-wizard__footer"><Button variant="outline" onClick={onClose} disabled={pending}>Cancel</Button>{step > 0 && <Button variant="outline" onClick={() => go(step - 1)} disabled={pending}><ArrowLeft className="h-4 w-4" /> Back</Button>}{step < 3 ? <Button onClick={() => go(step + 1)} disabled={!currentValid || pending}>Next <ArrowRight className="h-4 w-4" /></Button> : <Button onClick={() => void submit()} disabled={!currentValid || pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{pending ? "Creating…" : "Create run"}</Button>}</DialogFooter>
    </DialogContent>
  </Dialog>;
}
