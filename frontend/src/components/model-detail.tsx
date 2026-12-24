import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Loader2, Zap, AlertCircle, CheckCircle2, Key, Copy, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import type { ModelConfig } from "@/api/hooks";
import { useTestModelConnection } from "@/api/hooks";

interface ModelDetailProps {
  model: ModelConfig;
  projectId: string;
}

function maskApiKey(key: string | undefined): string {
  if (!key) return "••••••••";
  if (key.length <= 8) return "••••••••";
  return key.slice(0, 4) + "••••••••" + key.slice(-4);
}

export function ModelDetail({ model, projectId }: ModelDetailProps) {
  const navigate = useNavigate();
  const [_dialogOpen, _setDialogOpen] = useState(false); void _dialogOpen; void _setDialogOpen;
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [rotateKeyDialogOpen, setRotateKeyDialogOpen] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [newApiKey, setNewApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [rotateKeyError, setRotateKeyError] = useState("");
  const [editForm, setEditForm] = useState({
    name: model.name,
    provider: model.provider,
    modelName: model.model,
    temperature: model.parameters?.temperature ?? 0.7,
    maxTokens: model.parameters?.max_tokens ?? 4096,
    baseUrl: model.parameters?.base_url ?? "",
  });

  const testConnection = useTestModelConnection(projectId);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result: any = await testConnection.mutateAsync(model.id);
      setTestResult({
        success: !!result?.success,
        message: result?.success
          ? `Success: ${result?.model_name || model.name} (${result?.latency_ms ?? 0}ms)`
          : (result?.error || 'Test failed'),
      });
    } catch (err: any) {
      setTestResult({ success: false, message: err?.message || "Test connection failed" });
    } finally {
      setTesting(false);
    }
  };

  const handleRotateKey = async () => {
    setRotateKeyError("");
    if (!newApiKey.trim()) {
      setRotateKeyError("New API key is required");
      return;
    }
    try {
      await (await import('@/api/client')).api.patch(`/projects/${projectId}/models/${model.id}`, {
        name: model.name,
        provider: model.provider,
        model: (model as any).model ?? (model as any).modelName,
        parameters: (model as any).parameters || {},
        apiKey: newApiKey.trim(),
      });
      setRotateKeyDialogOpen(false);
      setNewApiKey("");
      setTestResult({ success: true, message: "API key updated." });
    } catch (e: any) {
      setRotateKeyError(e?.message || "Failed to rotate key");
    }
  };

  const handleUpdateModel = async () => {
    try {
      await (await import('@/api/client')).api.patch(`/projects/${projectId}/models/${model.id}`, {
        name: editForm.name,
        provider: editForm.provider,
        model: editForm.modelName,
        parameters: { temperature: parseFloat(editForm.temperature) || 0.7, maxTokens: parseInt(editForm.maxTokens) || 1024, baseUrl: editForm.baseUrl || undefined },
        apiKey: undefined,
      });
      setEditDialogOpen(false);
      setTestResult({ success: true, message: "Model updated." });
    } catch (e: any) {
      setTestResult({ success: false, message: e?.message || "Model update failed" });
      setEditDialogOpen(false);
    }
  };

  const formatParameters = (params: Record<string, any>) => {
    return Object.entries(params)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back to models">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-display font-bold">{model.name}</h1>
            <p className="text-muted-foreground">{model.provider} · {model.model}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setEditDialogOpen(true)}>
            Update Config
          </Button>
          <Button variant="outline" onClick={() => setRotateKeyDialogOpen(true)}>
            <Key className="mr-2 h-4 w-4" />Rotate Key
          </Button>
        </div>
      </div>

      {testResult && (
        <Alert variant={testResult.success ? "success" : "destructive"} className="mb-4">
          <AlertDescription className="flex items-center gap-2">
            {testResult.success ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {testResult.message}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2">
              <div>
                <Label className="text-xs text-muted-foreground">Provider</Label>
                <Badge variant="outline">{model.provider}</Badge>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Model</Label>
                <p className="font-mono text-sm">{model.model}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Parameters</Label>
                <p className="text-sm text-muted-foreground font-mono">{formatParameters(model.parameters)}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Created</Label>
                <p className="text-sm text-muted-foreground">{new Date(model.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">API Key</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="stored-api-key" className="text-xs text-muted-foreground">Encrypted Key</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="stored-api-key"
                  value={showKey ? "********" : maskApiKey(undefined)}
                  readOnly
                  className="flex-1 font-mono"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowKey(!showKey)}
                  aria-label={showKey ? "Hide key" : "Show key"}
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => navigator.clipboard.writeText(maskApiKey(undefined))} aria-label="Copy masked API key">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">API key is encrypted at rest and write-only in the API</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Connection Test</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">Test the model connection to verify configuration</p>
            <Button
              onClick={handleTestConnection}
              disabled={testing}
              className="w-full"
            >
              {testing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <Zap className="mr-2 h-4 w-4" />
                  Test Connection
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Update Model Configuration</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-provider">Provider</Label>
                <Input
                  id="edit-provider"
                  value={editForm.provider}
                  readOnly
                  className="bg-muted"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-model">Model</Label>
                <Input
                  id="edit-model"
                  value={editForm.modelName}
                  onChange={(e) => setEditForm({ ...editForm, modelName: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-temperature">Temperature</Label>
                <Input
                  id="edit-temperature"
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  value={editForm.temperature}
                  onChange={(e) => setEditForm({ ...editForm, temperature: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-maxTokens">Max Tokens</Label>
                <Input
                  id="edit-maxTokens"
                  type="number"
                  step="1"
                  min="1"
                  value={editForm.maxTokens}
                  onChange={(e) => setEditForm({ ...editForm, maxTokens: parseInt(e.target.value) || 0 })}
                />
              </div>
              {(editForm.provider === "custom" || editForm.provider === "openai-compatible") && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="edit-baseUrl">Base URL</Label>
                  <Input
                    id="edit-baseUrl"
                    type="url"
                    value={editForm.baseUrl}
                    onChange={(e) => setEditForm({ ...editForm, baseUrl: e.target.value })}
                    placeholder="https://api.example.com/v1"
                  />
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateModel}>Update</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={rotateKeyDialogOpen} onOpenChange={setRotateKeyDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rotate API Key</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              Enter a new API key to replace the current one. The old key will be invalidated immediately.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="new-api-key">New API Key</Label>
              <Input
                id="new-api-key"
                type="password"
                value={newApiKey}
                onChange={(e) => { setNewApiKey(e.target.value); setRotateKeyError(""); }}
                placeholder="sk-..."
                error={rotateKeyError}
              />
              {rotateKeyError && <p className="text-sm text-destructive" role="alert">{rotateKeyError}</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setRotateKeyDialogOpen(false); setNewApiKey(""); }}>
                Cancel
              </Button>
              <Button onClick={handleRotateKey} disabled={!newApiKey.trim()}>
                Rotate Key
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
