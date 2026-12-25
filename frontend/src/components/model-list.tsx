"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, CheckCircle2, XCircle, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { useModels, useCreateModel, useTestModelConnection } from "@/api/hooks";
import type { ModelConfig } from "@/api/hooks";
import { ModelDialog } from "./model-dialog";

interface ModelListProps {
  projectId: string;
  onModelSelect?: (model: ModelConfig) => void;
  pageSize?: number;
}

export function ModelList({ projectId, onModelSelect, pageSize = 20 }: ModelListProps) {
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelConfig | null>(null);

  const { data, isLoading, error } = useModels(projectId, page, pageSize);
  const createModel = useCreateModel(projectId);
  const testConnection = useTestModelConnection(projectId);

  const handleCreate = () => {
    setSelectedModel(null);
    setDialogOpen(true);
  };

  const handleEdit = (model: ModelConfig) => {
    setSelectedModel(model);
    setDialogOpen(true);
  };

  const handleTestConnection = async (modelId: string) => {
    try {
      const r: any = await testConnection.mutateAsync(modelId);
      if (!r?.success) window.alert(r?.error || 'Model test failed');
      else window.alert(`Model test OK (${r.latency_ms ?? 0}ms)`);
    } catch (e: any) {
      window.alert(e?.message || 'Model test failed');
    }
  };

  const models = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Models</h2>
            <p className="text-sm text-muted-foreground">Configured model providers for this project.</p>
          </div>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add Model
          </Button>
        </div>

        {isLoading ? (
          <div className="py-8 text-sm text-muted-foreground">Loading models...</div>
        ) : error ? (
          <div className="py-8 text-sm text-destructive">Failed to load models.</div>
        ) : models.length === 0 ? (
          <div className="py-8 text-sm text-muted-foreground">No models configured yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {models.map((model) => (
                  <TableRow key={model.id} className={onModelSelect ? "cursor-pointer" : ""} onClick={() => onModelSelect?.(model)}>
                    <TableCell className="font-medium">{model.name}</TableCell>
                    <TableCell>{model.provider}</TableCell>
                    <TableCell>{model.model}</TableCell>
                    <TableCell>
                      {String((model as any).lastTestStatus ?? "") === "success" ? (
                        <Badge variant="outline" className="gap-1"><CheckCircle2 className="h-3 w-3" />Connected</Badge>
                      ) : String((model as any).lastTestStatus ?? "") === "failure" ? (
                        <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" />Failed</Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1"><HelpCircle className="h-3 w-3" />Untested</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button variant="outline" size="sm" onClick={() => handleTestConnection(model.id)} disabled={testConnection.isPending}>
                          Test
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleEdit(model)}>
                          Edit
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" aria-label="Previous model page" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" aria-label="Next model page" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>

      <ModelDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={async (data) => { await createModel.mutateAsync(data as any); }}
        onUpdate={async (id, data) => { await (await import('@/api/client')).api.patch(`/projects/${projectId}/models/${id}`, { name: data.name, provider: data.provider, model: data.model, parameters: data.parameters, apiKey: data.apiKey }); }}
        editingModel={selectedModel}
      />
    </Card>
  );
}
