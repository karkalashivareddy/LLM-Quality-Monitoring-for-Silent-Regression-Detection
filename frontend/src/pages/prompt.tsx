"use client";

import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import {
  usePrompts,
  useCreatePrompt,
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
import { useState, useMemo } from "react";
import { formatDate } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

const SAMPLE_DATA = {
  input: "What is the capital of France?",
  expected_output: "Paris is the capital of France.",
  rubric: "Answer should be accurate and concise.",
};

function renderTemplate(template: string, data: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] || `{{${key}}}`);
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
  const { data, isLoading, refetch } = usePrompts(projectId, page, size);
  const createPrompt = useCreatePrompt(projectId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", template: "", description: "" });
  const [formErrors, setFormErrors] = useState<Partial<typeof formData>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Partial<typeof formData> = {};
    if (!formData.name.trim()) errors.name = "Name is required";
    if (!formData.template.trim()) errors.template = "Template is required";
    else errors.template = validateTemplate(formData.template);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    try {
      await createPrompt.mutateAsync(formData);
      setIsCreateOpen(false);
      setFormData({ name: "", template: "", description: "" });
      setFormErrors({});
      refetch();
    } catch {
      toast({ title: "Prompt could not be created", description: "Check your access and try again.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">Prompts</h1>
        <Button onClick={() => setIsCreateOpen(true)}><Plus className="mr-2 h-4 w-4" />Create Prompt</Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <Card className="hidden lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Latest Version</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.items.map((prompt) => (
                  <TableRow key={prompt.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium"><button type="button" className="text-left underline decoration-border underline-offset-2" onClick={() => navigate(`/projects/${projectId}/prompts/${prompt.id}`)}>{prompt.name}</button></TableCell>
                    <TableCell>
                      <Badge variant="secondary">v{prompt.version}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[300px] truncate">
                      {prompt.description || "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(prompt.created_at)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/projects/${projectId}/prompts/${prompt.id}`)}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {(!data?.items.length || data.items.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No prompts yet. Create your first prompt!
                    </TableCell>
                  </TableRow>
                )}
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
                    <span className="min-w-0 truncate font-semibold">{prompt.name}</span>
                    <Badge variant="secondary">v{prompt.version}</Badge>
                  </span>
                  <span className="mt-2 block text-sm text-muted-foreground">{prompt.description || "No description"}</span>
                  <span className="mt-3 block text-xs text-muted-foreground">Updated {formatDate(prompt.created_at)}</span>
                </button>
              </Card>
            ))}
            {(!data?.items.length || data.items.length === 0) && (
              <Card className="p-6 text-center text-muted-foreground">No prompts yet. Create your first prompt!</Card>
            )}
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

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Prompt</DialogTitle>
            <DialogDescription>
              Create a new prompt template with placeholders for input, expected_output, and rubric.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
              <div className="space-y-4 p-6 pt-4">
                <Input
                  label="Name"
                  placeholder="e.g., QA Prompt v1"
                  value={formData.name}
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
                  rows={6}
                />
                <Input
                  label="Description (optional)"
                  placeholder="Brief description of this prompt"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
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
}: {
  prompt: PromptVersion;
  onSaveVersion: (template: string, description: string) => Promise<void>;
}) {
  const [template, setTemplate] = useState(prompt.template);
  const [description, setDescription] = useState(prompt.description);
  const [previewData, setPreviewData] = useState(SAMPLE_DATA);
  const [activePreviewTab, setActivePreviewTab] = useState<"template" | "rendered">("rendered");
  const [templateError, setTemplateError] = useState<string>();

  const renderedPreview = useMemo(
    () => renderTemplate(template, previewData),
    [template, previewData]
  );

  const handleSave = async () => {
    const error = validateTemplate(template);
    setTemplateError(error);
    if (error) return;
    await onSaveVersion(template, description);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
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
              className="font-mono text-sm"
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
            <Button onClick={handleSave} className="w-full">
              <Save className="mr-2 h-4 w-4" />Save New Version
            </Button>
          </CardContent>
        </Card>

        <Card>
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
            <div className="p-4 bg-muted/50 rounded-lg border min-h-[200px] font-mono text-sm whitespace-pre-wrap">
              {activePreviewTab === "template" ? (
                <pre>{template}</pre>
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

function PromptVersions({
  projectId,
  promptId,
  currentVersion,
  onVersionSelect,
}: {
  projectId: string;
  promptId: string;
  currentVersion: number;
  onVersionSelect: (version: number) => void;
}) {
  const [page, setPage] = useState(1);
  const [size] = useState(20);
  const { data, isLoading } = usePrompts(projectId, page, size);

  const promptVersions = useMemo(() => {
    return data?.items.filter((p) => p.id === promptId).sort((a, b) => b.version - a.version) || [];
  }, [data, promptId]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Versions</h3>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Version</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Template Preview</TableHead>
                  <TableHead className="w-[120px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {promptVersions.map((version) => (
                  <TableRow
                    key={version.version}
                    className={version.version === currentVersion ? "bg-primary/5" : ""}
                  >
                    <TableCell className="font-medium">
                      <Badge variant={version.version === currentVersion ? "default" : "outline"}>
                        v{version.version}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {version.description || "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(version.created_at)}</TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground max-w-[400px] truncate">
                      {version.template.slice(0, 100)}...
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onVersionSelect(version.version)}
                        disabled={version.version === currentVersion}
                      >
                        Select
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {promptVersions.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No versions found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>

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
    </div>
  );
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
                .sort((a, b) => a.version - b.version)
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
                .sort((a, b) => a.version - b.version)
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

function PromptDetail({
  projectId,
  promptId,
}: {
  projectId: string;
  promptId: string;
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const versionParam = searchParams.get("version");
  const initialVersion = versionParam ? parseInt(versionParam) : null;

  const { data: promptsData, isLoading, refetch } = usePrompts(projectId, 1, 100);
  const createPrompt = useCreatePrompt(projectId);

  const allVersions = useMemo(() => {
    return promptsData?.items.filter((p) => p.id === promptId).sort((a, b) => b.version - a.version) || [];
  }, [promptsData, promptId]);

  const currentVersion = initialVersion || allVersions[0]?.version;
  const prompt = allVersions.find((v) => v.version === currentVersion);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!prompt) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          Prompt not found
        </CardContent>
      </Card>
    );
  }

  const handleSaveVersion = async (template: string, description: string) => {
    try {
      await createPrompt.mutateAsync({
        name: prompt.name,
        template,
        description,
      });
      refetch();
      toast({ title: "New prompt version saved" });
    } catch {
      toast({ title: "Prompt version could not be saved", description: "Check your access and try again.", variant: "destructive" });
    }
  };

  const handleVersionSelect = (version: number) => {
    navigate(`/projects/${projectId}/prompts/${promptId}?version=${version}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back to prompts">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{prompt.name}</h1>
            <p className="text-muted-foreground">Version {prompt.version} • {formatDate(prompt.created_at)}</p>
          </div>
        </div>
        <Badge variant="secondary">v{prompt.version}</Badge>
      </div>

      <Tabs defaultValue="editor" className="space-y-4">
        <TabsList>
          <TabsTrigger value="editor">
            <Code className="mr-2 h-4 w-4" />Editor
          </TabsTrigger>
          <TabsTrigger value="versions">
            <GitCompare className="mr-2 h-4 w-4" />Versions
          </TabsTrigger>
          <TabsTrigger value="diff">
            <GitCompare className="mr-2 h-4 w-4" />Diff
          </TabsTrigger>
        </TabsList>

        <TabsContent value="editor">
          <PromptEditor prompt={prompt} onSaveVersion={handleSaveVersion} />
        </TabsContent>

        <TabsContent value="versions">
          <PromptVersions
            projectId={projectId}
            promptId={promptId}
            currentVersion={currentVersion}
            onVersionSelect={handleVersionSelect}
          />
        </TabsContent>

        <TabsContent value="diff">
          <PromptDiff allVersions={allVersions} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function PromptPage() {
  const { projectId, promptId } = useParams<{ projectId: string; promptId: string }>();

  if (!projectId) return null;

  if (!promptId) {
    return <PromptList projectId={projectId} onCreatePrompt={() => {}} />;
  }

  return <PromptDetail projectId={projectId} promptId={promptId} />;
}
