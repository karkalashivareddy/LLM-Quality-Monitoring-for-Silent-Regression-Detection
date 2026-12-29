"use client";

import { Link, useParams, useNavigate } from "react-router-dom";
import {
  usePrompts,
  useCreatePrompt,
  usePrompt,
  usePromptLineage,
  useCreatePromptVersion,
} from "@/api/hooks";
import type { PromptVersion } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2, ChevronLeft, Plus, Save, Eye, Code, GitCompare } from "lucide-react";
import { useState, useMemo, useRef } from "react";
import { formatDate } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

const SAMPLE_DATA = {
  input: "What is the capital of France?",
  expected_output: "Paris is the capital of France.",
  rubric: "Answer should be accurate and concise.",
};

function renderTemplate(template: string, data: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] ?? `{{${key}}}`);
}

function validateTemplate(template: string): string | undefined {
  const allowed = new Set(["input", "expected_output", "rubric"]);
  const variables = [...template.matchAll(/\{\{([^{}]+)\}\}/g)].map((match) => match[1].trim());
  const unknown = [...new Set(variables.filter((variable) => !allowed.has(variable)))];
  if (unknown.length > 0) return `Unknown placeholder${unknown.length === 1 ? "" : "s"}: ${unknown.join(", ")}. Use {{input}}, {{expected_output}}, or {{rubric}}.`;
  if (!variables.includes("input")) return "Template must include the {{input}} placeholder.";
  return undefined;
}

function diffStrings(base: string, target: string): { base: string[]; target: string[] } {
  const baseLines = base.split("\n");
  const targetLines = target.split("\n");
  const maxLines = Math.max(baseLines.length, targetLines.length);

  const baseResult: string[] = [];
  const targetResult: string[] = [];

  for (let i = 0; i < maxLines; i++) {
    const baseLine = baseLines[i] || "";
    const targetLine = targetLines[i] || "";

    if (baseLine === targetLine) {
      baseResult.push(baseLine);
      targetResult.push(targetLine);
    } else {
      if (baseLine) baseResult.push(`- ${baseLine}`);
      if (targetLine) targetResult.push(`+ ${targetLine}`);
    }
  }

  return { base: baseResult, target: targetResult };
}

function PromptList({
  projectId,
  onCreatePrompt: _onCreatePrompt,
}: {
  projectId: string;
  onCreatePrompt: () => void;
}) {
  void _onCreatePrompt;
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [size] = useState(20);
  const { data, isLoading, isError, refetch } = usePrompts(projectId, page, size);
  const createPrompt = useCreatePrompt(projectId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", template: "", description: "" });
  const [formErrors, setFormErrors] = useState<Partial<typeof formData>>({});
  const [submitError, setSubmitError] = useState("");
  const submitting = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    setSubmitError("");
    const errors: Partial<typeof formData> = {};
    if (!formData.name.trim()) errors.name = "Name is required";
    if (!formData.template.trim()) errors.template = "Template is required";
    else {
      const templateError = validateTemplate(formData.template);
      if (templateError) errors.template = templateError;
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    submitting.current = true;
    try {
      await createPrompt.mutateAsync({ ...formData, name: formData.name.trim() });
      setIsCreateOpen(false);
      setFormData({ name: "", template: "", description: "" });
      setFormErrors({});
      void refetch();
    } catch {
      setSubmitError("Prompt could not be created. Check project access or your connection and try again.");
    } finally {
      submitting.current = false;
    }
  };

  return (
    <div className="space-y-6">
      <header className="atlas-prompt-masthead" onPointerMove={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--atlas-manuscript-light", `${((event.clientX - bounds.left) / bounds.width) * 100}%`); }}>
        <div><h1 className="font-display">Prompts</h1><p>Versioned instructions for reproducible evaluations.</p>{(data?.total ?? 0) > 0 && <Button onClick={() => setIsCreateOpen(true)}><Plus className="size-4" />Create Prompt</Button>}</div><span className="atlas-prompt-masthead__art" aria-hidden="true" />
      </header>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : isError ? (
        <section role="alert" className="border border-destructive/40 bg-surface p-6">
          <h2 className="font-display text-2xl font-semibold">Prompts could not be loaded</h2>
          <p className="mt-2 text-sm text-muted-foreground">Check your connection or project access, then try again.</p>
          <Button variant="outline" className="mt-4" onClick={() => void refetch()}>Retry prompts</Button>
        </section>
      ) : !data?.items.length ? (
        <section className="atlas-prompt-empty" aria-labelledby="prompt-empty-title">
          <div><h2 id="prompt-empty-title" className="font-display text-3xl font-semibold">Prepare your first prompt</h2><p>Write a template with an <code>{"{{input}}"}</code> placeholder. Preview it against sample case data, then save a version for evaluation.</p><Button onClick={() => setIsCreateOpen(true)}><Plus className="size-4" aria-hidden="true" />Create prompt</Button></div>
          <ol aria-label="Prompt preparation steps"><li><span>01</span> Write a template</li><li><span>02</span> Validate placeholders</li><li><span>03</span> Save a version</li></ol>
        </section>
      ) : (
        <>
          <Card className="atlas-prompt-collection hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Version</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Created</TableHead>

                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.items.map((prompt) => (
                  <TableRow key={prompt.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium"><Link className="atlas-prompt-record__link" to={`/projects/${projectId}/prompts/${prompt.id}`}>{prompt.name}</Link></TableCell>
                    <TableCell>
                      <Badge variant="secondary">v{prompt.version}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[300px] truncate">
                      {prompt.description || "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(prompt.created_at)}
                    </TableCell>
                  </TableRow>
                ))}

              </TableBody>
            </Table>
          </Card>
          <div className="space-y-3 lg:hidden">
            {data?.items.map((prompt) => (
              <Card key={prompt.id} className="p-4">
                <button
                  type="button"
                  className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => navigate(`/projects/${projectId}/prompts/${prompt.id}`)}
                  aria-label={`View prompt ${prompt.name}`}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="min-w-0 break-words font-semibold">{prompt.name}</span>
                    <Badge variant="secondary">v{prompt.version}</Badge>
                  </span>
                  <span className="mt-2 block text-sm text-muted-foreground">{prompt.description || "No description"}</span>
                  <span className="mt-3 block text-xs text-muted-foreground">Created {formatDate(prompt.created_at)}</span>
                </button>
              </Card>
            ))}

          </div>

          {data && data.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {data.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                disabled={page === data.pages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      <Dialog open={isCreateOpen} onOpenChange={(open) => { if (!submitting.current) setIsCreateOpen(open); }}>
        <DialogContent className="atlas-prompt-create max-h-[90svh] w-[min(calc(100vw-28px),760px)] overflow-y-auto" onEscapeKeyDown={(event) => { if (submitting.current) event.preventDefault(); }}>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Create Prompt</DialogTitle>
            <DialogDescription>
              Write an instruction template. Include the required {"{{input}}"} placeholder.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
              <div className="atlas-prompt-create__fields space-y-4 py-4">
                <Input
                  label="Name"
                  placeholder="e.g., QA Prompt v1"
                  value={formData.name}
                  autoFocus
                  maxLength={200}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, name: e.target.value }));
                    setFormErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  error={formErrors.name}
                />
                <Textarea
                  label="Template"
                  placeholder="Enter your prompt template. Use {{input}}, {{expected_output}}, {{rubric}} as placeholders."
                  value={formData.template}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, template: e.target.value }));
                    setFormErrors((prev) => ({ ...prev, template: undefined }));
                  }}
                  error={formErrors.template}
                  rows={9}
                  maxLength={50000}
                  className="atlas-prompt-writing-surface"
                />
                <Input
                  label="Description (optional)"
                  placeholder="Brief description of this prompt"
                  value={formData.description}
                  maxLength={2000}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
            {submitError && <p className="atlas-prompt-submit-error" role="alert">{submitError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)} disabled={createPrompt.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={createPrompt.isPending}>
                <Save className="mr-2 h-4 w-4" />Create Prompt
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PromptEditor({
  prompt,
  onSaveVersion,
  saving,
}: {
  prompt: PromptVersion;
  onSaveVersion: (template: string, description: string) => Promise<void>;
  saving: boolean;
}) {
  const [template, setTemplate] = useState(prompt.template);
  const [description, setDescription] = useState(prompt.description);
  const [previewData, setPreviewData] = useState(SAMPLE_DATA);
  const [activePreviewTab, setActivePreviewTab] = useState<"template" | "rendered">("rendered");
  const [templateError, setTemplateError] = useState<string>();
  const [saveError, setSaveError] = useState("");

  const renderedPreview = useMemo(
    () => renderTemplate(template, previewData),
    [template, previewData]
  );

  const handleSave = async () => {
    const error = validateTemplate(template);
    setTemplateError(error);
    if (error) return;
    setSaveError("");
    try { await onSaveVersion(template, description); } catch { setSaveError("Prompt version could not be saved. Check project access or your connection and retry."); }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="atlas-prompt-editor">
          <CardHeader className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Editor</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActivePreviewTab("template")}
                className={activePreviewTab === "template" ? "bg-primary text-primary-foreground" : ""}
              >
                <Code className="mr-2 h-4 w-4" />Template
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActivePreviewTab("rendered")}
                className={activePreviewTab === "rendered" ? "bg-primary text-primary-foreground" : ""}
              >
                <Eye className="mr-2 h-4 w-4" />Preview
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Label htmlFor="prompt-template">Prompt template</Label>
            <Textarea
              id="prompt-template"
              value={template}
              onChange={(e) => {
                setTemplate(e.target.value);
                setTemplateError(validateTemplate(e.target.value));
              }}
              placeholder="Enter your prompt template..."
              rows={20}
              className="atlas-prompt-writing-surface font-mono text-sm"
              aria-invalid={!!templateError}
            />
            {templateError && <p role="alert" className="text-sm text-destructive">{templateError}</p>}
            <div className="space-y-2">
              <Label htmlFor="prompt-description">Description</Label>
              <Input
                id="prompt-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description for this version"
              />
            </div>
            {saveError && <p className="atlas-prompt-submit-error" role="alert">{saveError}</p>}
            <Button onClick={handleSave} className="w-full" loading={saving}>
              <Save className="mr-2 h-4 w-4" />Save New Version
            </Button>
          </CardContent>
        </Card>

        <Card className="atlas-prompt-preview">
          <CardHeader>
            <CardTitle>Live Preview</CardTitle>
            <CardDescription>Rendered with sample data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <Label htmlFor="preview-input">Sample Input</Label>
              <Textarea
                id="preview-input"
                value={previewData.input}
                onChange={(e) => setPreviewData((prev) => ({ ...prev, input: e.target.value }))}
                rows={3}
              />
              <Label htmlFor="preview-expected-output">Sample Expected Output</Label>
              <Textarea
                id="preview-expected-output"
                value={previewData.expected_output}
                onChange={(e) => setPreviewData((prev) => ({ ...prev, expected_output: e.target.value }))}
                rows={3}
              />
              <Label htmlFor="preview-rubric">Sample Rubric</Label>
              <Textarea
                id="preview-rubric"
                value={previewData.rubric}
                onChange={(e) => setPreviewData((prev) => ({ ...prev, rubric: e.target.value }))}
                rows={3}
              />
            </div>
            <div className="atlas-prompt-preview__output p-4 border min-h-[200px] font-mono text-sm whitespace-pre-wrap break-words">
              {activePreviewTab === "template" ? (
                <pre className="whitespace-pre-wrap break-words">{template}</pre>
              ) : (
                renderedPreview
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PromptVersions({ records, currentId, onSelect, truncated }: { records: PromptVersion[]; currentId: string; onSelect: (id: string) => void; truncated: boolean }) {
  return <section className="atlas-prompt-records">
    <h2 className="font-display text-2xl">Linked prompt versions</h2>
    <p className="mt-1 text-sm text-muted-foreground">These immutable records share an explicit prompt lineage. Older records without lineage metadata appear alone; their ancestry cannot be inferred.</p>
    {truncated && <p className="mt-2 text-sm text-inconclusive">This page shows part of the version history. Use the page controls to browse more.</p>}
    <div className="mt-4 overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Prompt</TableHead><TableHead>Version</TableHead><TableHead>Created</TableHead><TableHead>Action</TableHead></TableRow></TableHeader><TableBody>
      {records.map((record) => <TableRow key={record.id} className={record.id === currentId ? "bg-accent/60" : ""}><TableCell className="max-w-[20rem] break-words font-medium">{record.name}</TableCell><TableCell>v{record.version}</TableCell><TableCell>{formatDate(record.created_at)}</TableCell><TableCell><Button variant="outline" size="sm" onClick={() => onSelect(record.id)} disabled={record.id === currentId}>{record.id === currentId ? "Current" : "Open"}</Button></TableCell></TableRow>)}
    </TableBody></Table></div>
  </section>;
}

function PromptDiff({
  allVersions,
}: {
  allVersions: PromptVersion[];
}) {
  const [baseVersion, setBaseVersion] = useState<number | null>(null);
  const [targetVersion, setTargetVersion] = useState<number | null>(null);

  const basePrompt = allVersions.find((v) => v.version === baseVersion);
  const targetPrompt = allVersions.find((v) => v.version === targetVersion);

  const { base, target } = useMemo(() => {
    if (!basePrompt || !targetPrompt) return { base: [], target: [] };
    return diffStrings(basePrompt.template, targetPrompt.template);
  }, [basePrompt, targetPrompt]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Base Version</Label>
          <Select value={baseVersion?.toString() || ""} onValueChange={(v) => setBaseVersion(v ? parseInt(v) : null)}>
            <SelectTrigger>
              <SelectValue placeholder="Select base version" />
            </SelectTrigger>
            <SelectContent>
              {allVersions
                .slice().sort((a, b) => a.version - b.version)
                .map((v) => (
                  <SelectItem key={v.version} value={v.version.toString()}>
                    v{v.version} - {formatDate(v.created_at)}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Target Version</Label>
          <Select value={targetVersion?.toString() || ""} onValueChange={(v) => setTargetVersion(v ? parseInt(v) : null)}>
            <SelectTrigger>
              <SelectValue placeholder="Select target version" />
            </SelectTrigger>
            <SelectContent>
              {allVersions
                .slice().sort((a, b) => a.version - b.version)
                .map((v) => (
                  <SelectItem key={v.version} value={v.version.toString()}>
                    v{v.version} - {formatDate(v.created_at)}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {basePrompt && targetPrompt && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <GitCompare className="h-4 w-4" /> Base (v{baseVersion})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="font-mono text-sm bg-muted/50 p-4 rounded-lg max-h-[500px] overflow-auto">
                {base.map((line, i) => (
                  <div key={i} className={line.startsWith("-") ? "text-red-600" : "text-green-600"}>
                    {line}
                  </div>
                ))}
              </pre>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-600">
                <GitCompare className="h-4 w-4" /> Target (v{targetVersion})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="font-mono text-sm bg-muted/50 p-4 rounded-lg max-h-[500px] overflow-auto">
                {target.map((line, i) => (
                  <div key={i} className={line.startsWith("+") ? "text-green-600" : "text-red-600"}>
                    {line}
                  </div>
                ))}
              </pre>
            </CardContent>
          </Card>
        </div>
      )}

      {!basePrompt || !targetPrompt ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Select two versions to compare
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function PromptDetail({ projectId, promptId }: { projectId: string; promptId: string }) {
  const navigate = useNavigate();
  const promptQuery = usePrompt(projectId, promptId);
  const [lineagePage, setLineagePage] = useState(1);
  const listQuery = usePromptLineage(projectId, promptId, lineagePage, 20);
  const createPrompt = useCreatePromptVersion(projectId, promptId);
  const prompt = promptQuery.data;
  const records = listQuery.data?.items ?? [];

  if (promptQuery.isLoading) return <div className="grid min-h-64 place-items-center" role="status"><Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" /><span className="sr-only">Loading prompt</span></div>;
  if (promptQuery.isError || !prompt) return <section className="atlas-prompt-unavailable" role="alert"><h1 className="font-display text-2xl">Prompt unavailable</h1><p>This prompt is not available in the current project.</p><div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" onClick={() => void promptQuery.refetch()}>Retry prompt</Button><Button variant="outline" onClick={() => navigate(`/projects/${projectId}/prompts`)}>Back to prompts</Button></div></section>;

  const handleSaveVersion = async (template: string, description: string) => {
    const created = await createPrompt.mutateAsync({ template, description });
    toast({ title: "New prompt version saved" });
    navigate(`/projects/${projectId}/prompts/${encodeURIComponent(created.id)}`);
  };

  return <div className="atlas-prompt-detail space-y-5">
    <header className="atlas-prompt-detail__masthead">
      <div><Link to={`/projects/${projectId}/prompts`} className="inline-flex items-center gap-1 text-sm text-primary"><ChevronLeft className="size-4" />Back to prompts</Link><h1 className="mt-2 break-words font-display">{prompt.name}</h1><p>Version {prompt.version} · Created {formatDate(prompt.created_at)}</p></div><span className="atlas-prompt-detail__art" aria-hidden="true" />
    </header>
    <Tabs defaultValue="editor" className="space-y-4">
      <TabsList><TabsTrigger value="editor"><Code className="mr-2 size-4" />Editor</TabsTrigger><TabsTrigger value="versions"><GitCompare className="mr-2 size-4" />Versions</TabsTrigger><TabsTrigger value="diff"><GitCompare className="mr-2 size-4" />Compare versions</TabsTrigger></TabsList>
      <TabsContent value="editor"><PromptEditor key={prompt.id} prompt={prompt} onSaveVersion={handleSaveVersion} saving={createPrompt.isPending} /></TabsContent>
      <TabsContent value="versions">{listQuery.isError ? <section role="alert" className="atlas-prompt-unavailable"><p>Linked prompt versions could not be loaded.</p><Button variant="outline" onClick={() => void listQuery.refetch()}>Retry versions</Button></section> : <><PromptVersions records={records} currentId={prompt.id} onSelect={(id) => navigate(`/projects/${projectId}/prompts/${encodeURIComponent(id)}`)} truncated={(listQuery.data?.total ?? 0) > records.length} />{(listQuery.data?.pages ?? 1) > 1 && <nav aria-label="Prompt version pages" className="mt-3 flex items-center justify-end gap-2 text-sm"><Button variant="outline" size="sm" disabled={lineagePage <= 1} onClick={() => setLineagePage((value) => value - 1)}>Previous versions</Button><span>Page {lineagePage} of {listQuery.data?.pages}</span><Button variant="outline" size="sm" disabled={lineagePage >= (listQuery.data?.pages ?? 1)} onClick={() => setLineagePage((value) => value + 1)}>Next versions</Button></nav>}</>}</TabsContent>
      <TabsContent value="diff"><PromptDiff allVersions={records} /></TabsContent>
    </Tabs>
  </div>;
}

export function PromptPage() {
  const { projectId, promptId } = useParams<{ projectId: string; promptId: string }>();

  if (!projectId) return null;

  if (!promptId) {
    return <PromptList projectId={projectId} onCreatePrompt={() => {}} />;
  }

  return <PromptDetail projectId={projectId} promptId={promptId} />;
}
