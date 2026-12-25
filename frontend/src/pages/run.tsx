"use client";

import { useParams, useNavigate } from "react-router-dom";
import { Fragment, useState, useMemo } from "react";
import { useRuns, useRun, useRunItems, useExecuteRun, useCancelRun, useCreateRun, usePrompts, useModels, useAllDatasetVersions } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Loader2, ChevronLeft, ChevronRight, Play, Square, Check, ArrowLeft, Database, Search, Eye, ArrowRight, CircleCheck, Clock3, TriangleAlert, CircleSlash } from "lucide-react";
import { formatDate, formatNumber } from "@/lib/utils";
import { cn } from "@/lib/utils";

const statusStyles: Record<string, string> = {
  PENDING: "bg-muted text-muted-foreground border-border",
  QUEUED: "bg-primary/10 text-primary border-primary/20",
  RUNNING: "bg-accent/10 text-accent border-accent/20",
  COMPLETED: "bg-ok/10 text-ok border-ok/20",
  FAILED: "bg-regression/10 text-regression border-regression/20",
  CANCELLED: "bg-muted text-muted-foreground border-border",
};

function getStatusBadge(status: string) {
  const StatusIcon = status === "COMPLETED" ? CircleCheck
    : status === "FAILED" ? TriangleAlert
      : status === "CANCELLED" ? CircleSlash
        : status === "RUNNING" ? Loader2
          : Clock3;
  return (
    <Badge variant="outline" className={cn("gap-1", statusStyles[status] || statusStyles.PENDING)}>
      <StatusIcon className={cn("size-3.5", status === "RUNNING" && "motion-safe:animate-spin")} aria-hidden="true" />
      {status}
    </Badge>
  );
}

export function RunListPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [wizardOpen, setWizardOpen] = useState(false);

  const { data: runs, isLoading, refetch } = useRuns(projectId!, page, pageSize);

  const createRun = useCreateRun(projectId ?? "");

  const handleCreateRun = async (data: { dataset_version_id: string; prompt_version_id: string; model_config_id: string }) => {
    const created: any = await createRun.mutateAsync(data);
    setWizardOpen(false);
    refetch();
    if (created?.id) {
      navigate(`/projects/${projectId}/runs/${created.id}`);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Evaluation Runs</h1>
          <p className="text-muted-foreground">Manage and monitor evaluation runs</p>
        </div>
        <Button onClick={() => setWizardOpen(true)}>
          <Database className="mr-2 h-4 w-4" />
          Create Run
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Runs ({runs?.total || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search runs..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="hidden overflow-x-auto lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Dataset Version</TableHead>
                    <TableHead>Prompt Version</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runs?.items.map((run) => (
                    <TableRow
                      key={run.id}
                      onClick={() => navigate(`/projects/${projectId}/runs/${run.id}`)}
                      className="cursor-pointer hover:bg-muted/50"
                    >
                      <TableCell>{getStatusBadge(run.status)}</TableCell>
                      <TableCell className="font-mono text-sm">{run.dataset_version_id.slice(0, 12)}...</TableCell>
                      <TableCell className="font-mono text-sm">{run.prompt_version_id.slice(0, 12)}...</TableCell>
                      <TableCell className="font-mono text-sm">{run.model_config_id.slice(0, 12)}...</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress aria-label="Evaluation run completion" value={run.total_items > 0 ? (run.completed_items / run.total_items) * 100 : 0} className="flex-1 max-w-xs" />
                          <span className="text-sm text-muted-foreground font-mono">
                            {run.completed_items}/{run.total_items}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(run.created_at)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" aria-label="View run details" onClick={(e) => { e.stopPropagation(); navigate(`/projects/${projectId}/runs/${run.id}`); }}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="space-y-3 lg:hidden">
              {runs?.items.map((run) => (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => navigate(`/projects/${projectId}/runs/${run.id}`)}
                  className="w-full rounded-xl border border-border bg-card p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`View evaluation run ${run.id}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    {getStatusBadge(run.status)}
                    <span className="text-xs text-muted-foreground">{formatDate(run.created_at)}</span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-xs text-muted-foreground">Dataset version</dt><dd className="truncate font-mono">{run.dataset_version_id.slice(0, 12)}...</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Prompt version</dt><dd className="truncate font-mono">{run.prompt_version_id.slice(0, 12)}...</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Model</dt><dd className="truncate font-mono">{run.model_config_id.slice(0, 12)}...</dd></div>
                    <div><dt className="text-xs text-muted-foreground">Progress</dt><dd className="font-mono">{run.completed_items}/{run.total_items}</dd></div>
                  </dl>
                </button>
              ))}
            </div>

            {runs && runs.pages > 1 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Page {runs.page} of {runs.pages} ({runs.total} total)
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={runs.page <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(runs.pages, p + 1))}
                    disabled={runs.page >= runs.pages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <CreateRunWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        projectId={projectId!}
        onSuccess={handleCreateRun}
      />
    </div>
  );
}

interface CreateRunWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onSuccess: (data: { dataset_version_id: string; prompt_version_id: string; model_config_id: string }) => Promise<void>;
}

function CreateRunWizard({ open, onOpenChange, projectId, onSuccess }: CreateRunWizardProps) {
  const [step, setStep] = useState(1);
  const [selectedDatasetVersion, setSelectedDatasetVersion] = useState<string>("");
  const [selectedPromptVersion, setSelectedPromptVersion] = useState<string>("");
  const [selectedModelConfig, setSelectedModelConfig] = useState<string>("");
  const [datasetSearch, setDatasetSearch] = useState("");
  const [promptSearch, setPromptSearch] = useState("");
  const [modelSearch, setModelSearch] = useState("");

  const nextStep = () => {
    if (step === 1 && selectedDatasetVersion) setStep(2);
    else if (step === 2 && selectedPromptVersion) setStep(3);
    else if (step === 3 && selectedModelConfig) {
      onSuccess({
        dataset_version_id: selectedDatasetVersion,
        prompt_version_id: selectedPromptVersion,
        model_config_id: selectedModelConfig,
      });
    }
  };

  const prevStep = () => setStep((s) => Math.max(1, s - 1));

  const steps = [
    { number: 1, title: "Dataset Version", description: "Select a dataset version to evaluate" },
    { number: 2, title: "Prompt Version", description: "Choose the prompt template to use" },
    { number: 3, title: "Model Config", description: "Select the model configuration" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Evaluation Run</DialogTitle>
          <DialogDescription>Configure your evaluation run in 3 steps</DialogDescription>
        </DialogHeader>
        <Separator className="my-4" />

        <div className="flex items-center justify-between mb-6">
          {steps.map((s, i) => (
            <Fragment key={s.number}>
              <div className="flex items-center">
                <div
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors",
                    i + 1 < step
                      ? "bg-primary text-primary-foreground"
                      : i + 1 === step
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {i + 1 < step ? <Check className="h-4 w-4" /> : s.number}
                </div>
                {i < steps.length - 1 && (
                  <div
                    className={cn(
                      "w-16 h-0.5 mx-2",
                      i + 1 < step ? "bg-primary" : "bg-muted"
                    )}
                  />
                )}
              </div>
              <div className="hidden sm:block text-center w-40">
                <p className={cn("text-xs font-medium", i + 1 <= step ? "text-foreground" : "text-muted-foreground")}>
                  {s.title}
                </p>
                <p className={cn("text-xs", i + 1 <= step ? "text-muted-foreground" : "text-muted-foreground/50")}>
                  {s.description}
                </p>
              </div>
            </Fragment>
          ))}
        </div>

        <Separator className="mb-6" />

        {step === 1 && (
          <DatasetVersionStep
            projectId={projectId}
            search={datasetSearch}
            onSearchChange={setDatasetSearch}
            selectedId={selectedDatasetVersion}
            onSelect={setSelectedDatasetVersion}
          />
        )}

        {step === 2 && (
          <PromptVersionStep
            projectId={projectId}
            search={promptSearch}
            onSearchChange={setPromptSearch}
            selectedId={selectedPromptVersion}
            onSelect={setSelectedPromptVersion}
          />
        )}

        {step === 3 && (
          <ModelConfigStep
            projectId={projectId}
            search={modelSearch}
            onSearchChange={setModelSearch}
            selectedId={selectedModelConfig}
            onSelect={setSelectedModelConfig}
          />
        )}

        <Separator className="my-4" />
        <DialogFooter>
          <Button variant="outline" onClick={prevStep} disabled={step === 1}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          {step < 3 ? (
            <Button onClick={nextStep} disabled={step === 1 && !selectedDatasetVersion || step === 2 && !selectedPromptVersion}>
              Next
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={nextStep} disabled={!selectedModelConfig}>
              Create Run
              <Check className="ml-2 h-4 w-4" />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DatasetVersionStep({
  projectId,
  search,
  onSearchChange,
  selectedId,
  onSelect,
}: {
  projectId: string;
  search: string;
  onSearchChange: (v: string) => void;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { data, isLoading } = useAllDatasetVersions(projectId);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.filter((v) =>
      v.dataset_name?.toLowerCase().includes(search.toLowerCase()) ||
      v.description.toLowerCase().includes(search.toLowerCase()) ||
      v.id.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search]);

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="dataset-search">Search Dataset Versions</Label>
        <Input
          id="dataset-search"
          placeholder="Search by dataset name, version, description..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="mt-1"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filtered.map((v) => (
            <Button
              key={v.id}
              variant={selectedId === v.id ? "default" : "outline"}
              className="w-full justify-start text-left p-4"
              onClick={() => onSelect(v.id)}
            >
              <div className="flex items-center justify-between w-full">
                <div>
                  <div className="font-medium">{v.dataset_name} - v{v.version}</div>
                  <div className="text-sm text-muted-foreground">
                    {v.item_count} items • {formatDate(v.created_at)}
                  </div>
                </div>
                {selectedId === v.id && <Check className="h-5 w-5 text-primary" />}
              </div>
            </Button>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No dataset versions found
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PromptVersionStep({
  projectId,
  search,
  onSearchChange,
  selectedId,
  onSelect,
}: {
  projectId: string;
  search: string;
  onSearchChange: (v: string) => void;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { data, isLoading } = usePrompts(projectId, 1, 50);

  const filtered = useMemo(() => {
    if (!data?.items) return [];
    return data.items.filter((p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.template.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search]);

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="prompt-search">Search Prompt Versions</Label>
        <Input
          id="prompt-search"
          placeholder="Search by name, template..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="mt-1"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filtered.map((p) => (
            <Button
              key={p.id}
              variant={selectedId === p.id ? "default" : "outline"}
              className="w-full justify-start text-left p-4"
              onClick={() => onSelect(p.id)}
            >
              <div className="w-full">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{p.name} (v{p.version})</div>
                  {selectedId === p.id && <Check className="h-5 w-5 text-primary" />}
                </div>
                <div className="mt-2 text-sm text-muted-foreground font-mono max-h-16 overflow-hidden">
                  {p.template.slice(0, 200)}{p.template.length > 200 ? "..." : ""}
                </div>
              </div>
            </Button>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No prompt versions found
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ModelConfigStep({
  projectId,
  search,
  onSearchChange,
  selectedId,
  onSelect,
}: {
  projectId: string;
  search: string;
  onSearchChange: (v: string) => void;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { data, isLoading } = useModels(projectId, 1, 50);

  const filtered = useMemo(() => {
    if (!data?.items) return [];
    return data.items.filter((m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.provider.toLowerCase().includes(search.toLowerCase()) ||
      m.model.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search]);

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="model-search">Search Model Configs</Label>
        <Input
          id="model-search"
          placeholder="Search by name, provider, model..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="mt-1"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filtered.map((m) => (
            <Button
              key={m.id}
              variant={selectedId === m.id ? "default" : "outline"}
              className="w-full justify-start text-left p-4"
              onClick={() => onSelect(m.id)}
            >
              <div className="w-full">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">{m.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {m.provider} / {m.model}
                    </div>
                  </div>
                  {selectedId === m.id && <Check className="h-5 w-5 text-primary" />}
                </div>
                <div className="mt-2 text-xs text-muted-foreground font-mono">
                  {JSON.stringify(m.parameters).slice(0, 150)}...
                </div>
              </div>
            </Button>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No model configurations found
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function RunPage() {
  const { projectId, runId } = useParams<{ projectId: string; runId: string }>();
  const navigate = useNavigate();
  const [itemsPage, setItemsPage] = useState(1);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const { data: run, isLoading: runLoading, refetch: refetchRun } = useRun(projectId!, (runId ?? ""));
  const { data: items, isLoading: itemsLoading, refetch: refetchItems } = useRunItems(projectId!, (runId ?? ""), itemsPage, 50);
  const executeRun = useExecuteRun(projectId!, (runId ?? ""));
  const cancelRun = useCancelRun(projectId!, (runId ?? ""));

  const canExecute = run?.status === "PENDING" || run?.status === "QUEUED";
  const canCancel = run?.status === "RUNNING";

  const handleExecute = async () => {
    await executeRun.mutateAsync();
    // poll a bit for async worker updates (no SSE client wired yet)
    refetchRun();
    refetchItems();
    setTimeout(() => { refetchRun(); refetchItems(); }, 1000);
    setTimeout(() => { refetchRun(); refetchItems(); }, 3000);
  };

  const handleCancel = async () => {
    await cancelRun.mutateAsync();
    refetchRun();
    refetchItems();
  };

  if (runLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!run) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-display font-bold">Run {(runId ?? '').slice(0, 8)}...</h1>
          <p className="break-words text-muted-foreground [overflow-wrap:anywhere]">
            Dataset: {run.dataset_version_id.slice(0, 12)}... •
            Prompt: {run.prompt_version_id.slice(0, 12)}... •
            Model: {run.model_config_id.slice(0, 12)}...
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {getStatusBadge(run.status)}
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{run.total_items}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-ok">{run.completed_items}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-regression">{run.failed_items}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Progress
                aria-label="Evaluation run completion"
                value={run.total_items > 0 ? (run.completed_items / run.total_items) * 100 : 0}
                className="flex-1"
              />
              <span className="text-sm font-mono text-muted-foreground">
                {run.total_items > 0 ? Math.round((run.completed_items / run.total_items) * 100) : 0}%
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-2">
        {canExecute && (
          <Button onClick={handleExecute} disabled={executeRun.isPending}>
            <Play className="mr-2 h-4 w-4" />
            {executeRun.isPending ? "Executing..." : "Execute Run"}
          </Button>
        )}
        {canCancel && (
          <Button variant="destructive" onClick={handleCancel} disabled={cancelRun.isPending}>
            <Square className="mr-2 h-4 w-4" />
            {cancelRun.isPending ? "Cancelling..." : "Cancel Run"}
          </Button>
        )}
        {!canExecute && !canCancel && (
          <Badge variant="outline" className="text-muted-foreground">
            Run is {run.status.toLowerCase()}
          </Badge>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Run Items ({items?.total || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {itemsLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10"></TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Input</TableHead>
                      <TableHead>Output</TableHead>
                      <TableHead>Expected</TableHead>
                      <TableHead>Scores</TableHead>
                      <TableHead>Latency</TableHead>
                      <TableHead>Tokens</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items?.items.map((item) => (
                      <Fragment key={item.id}>
                        <TableRow
                          className={cn("cursor-pointer", expandedRow === item.id && "bg-muted/50")}
                          onClick={() => setExpandedRow(expandedRow === item.id ? null : item.id)}
                        >
                          <TableCell>
                            <ChevronRight
                              className={cn(
                                "h-4 w-4 transition-transform",
                                expandedRow === item.id && "rotate-90"
                              )}
                            />
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn(
                              item.status === "COMPLETED" && "bg-ok/10 text-ok border-ok/20",
                              item.status === "FAILED" && "bg-regression/10 text-regression border-regression/20",
                              item.status === "RUNNING" && "bg-accent/10 text-accent border-accent/20",
                              item.status === "PENDING" && "bg-muted text-muted-foreground border-border"
                            )}>
                              {item.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate font-mono text-sm">
                            {item.input.slice(0, 100)}{item.input.length > 100 ? "..." : ""}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate font-mono text-sm">
                            {item.output.slice(0, 100)}{item.output.length > 100 ? "..." : ""}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate font-mono text-sm">
                            {item.expected_output ? `${item.expected_output.slice(0, 100)}${item.expected_output.length > 100 ? "…" : ""}` : "Not provided"}
                          </TableCell>
                          <TableCell className="max-w-[220px] text-sm">
                            {item.scores.length ? item.scores.slice(0, 3).map((score) => `${score.name}: ${formatNumber(score.value)}`).join(" · ") : "No scores"}
                          </TableCell>
                          <TableCell className="font-mono text-sm">{item.latency_ms}ms</TableCell>
                          <TableCell className="font-mono text-sm">{formatNumber(item.token_count)}</TableCell>
                        </TableRow>
                        {expandedRow === item.id && (
                          <TableRow>
                            <TableCell colSpan={8} className="p-0">
                              <div className="p-4 bg-muted/30 border-t border-border">
                                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                                  <div>
                                    <label className="text-xs font-medium text-muted-foreground">Input</label>
                                    <pre className="mt-1 p-3 bg-background border border-border rounded text-sm font-mono whitespace-pre-wrap max-h-64 overflow-auto">
                                      {item.input}
                                    </pre>
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-muted-foreground">Output</label>
                                    <pre className="mt-1 p-3 bg-background border border-border rounded text-sm font-mono whitespace-pre-wrap max-h-64 overflow-auto">
                                      {item.output || "No output yet"}
                                    </pre>
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-muted-foreground">Expected output and rubric</label>
                                    <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap rounded border border-border bg-background p-3 font-mono text-sm">{item.expected_output || "No expected output"}{item.rubric ? `\n\nRubric:\n${item.rubric}` : ""}</pre>
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-muted-foreground">Metric scores</label>
                                    <div className="mt-1 max-h-64 space-y-2 overflow-auto rounded border border-border bg-background p-3 text-sm">
                                      {item.scores.length ? item.scores.map((score) => <div key={score.name} className="flex justify-between gap-3"><span className="truncate">{score.name}</span><span className="font-mono font-medium">{formatNumber(score.value)}</span></div>) : "No metric scores recorded"}
                                    </div>
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-muted-foreground">Details</label>
                                    <div className="mt-1 p-3 bg-background border border-border rounded text-sm font-mono whitespace-pre-wrap max-h-64 overflow-auto">
                                      ID: {item.id}
                                      <br />
                                      Dataset Item: {item.dataset_item_id}
                                      <br />
                                      Status: {item.status}
                                      <br />
                                      Latency: {item.latency_ms}ms
                                      <br />
                                      Tokens: {item.token_count}
                                      <br />
                                      Created: {formatDate(item.created_at)}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="space-y-3 lg:hidden">
                {items?.items.map((item) => (
                  <Card key={item.id} className="overflow-hidden">
                    <button
                      type="button"
                      className="w-full p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-expanded={expandedRow === item.id}
                      onClick={() => setExpandedRow(expandedRow === item.id ? null : item.id)}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <Badge variant="outline">{item.status}</Badge>
                        <span className="text-xs text-muted-foreground">{item.latency_ms}ms · {formatNumber(item.token_count)} tokens</span>
                      </div>
                      <span className="mt-3 block text-xs text-muted-foreground">Input</span>
                      <span className="mt-1 block break-words font-mono text-sm">{item.input.slice(0, 120)}{item.input.length > 120 ? "…" : ""}</span>
                      <span className="mt-3 block text-xs text-muted-foreground">Scores</span>
                      <span className="mt-1 block text-sm">{item.scores.length ? item.scores.map((score) => `${score.name}: ${formatNumber(score.value)}`).join(" · ") : "No scores"}</span>
                    </button>
                    {expandedRow === item.id && (
                      <div className="space-y-3 border-t p-4 text-sm">
                        <div><p className="text-xs text-muted-foreground">Output</p><p className="mt-1 break-words font-mono">{item.output || "No output yet"}</p></div>
                        <div><p className="text-xs text-muted-foreground">Expected output</p><p className="mt-1 break-words">{item.expected_output || "Not provided"}</p></div>
                        <div><p className="text-xs text-muted-foreground">Rubric</p><p className="mt-1 break-words">{item.rubric || "Not provided"}</p></div>
                      </div>
                    )}
                  </Card>
                ))}
              </div>

              {items && items.pages > 1 && (
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Page {items.page} of {items.pages} ({items.total} total)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setItemsPage((p) => Math.max(1, p - 1))}
                      disabled={items.page <= 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setItemsPage((p) => Math.min(items.pages, p + 1))}
                      disabled={items.page >= items.pages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
