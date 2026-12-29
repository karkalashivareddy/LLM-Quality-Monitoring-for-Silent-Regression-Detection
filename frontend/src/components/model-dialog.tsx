"use client";

import * as React from "react";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PasswordInput } from "@/components/ui/password-input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { ModelConfig } from "@/api/hooks";


interface ModelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    name: string;
    provider: string;
    model: string;
    parameters: Record<string, any>;
    apiKey: string;
  }) => Promise<void>;
  onUpdate?: (modelId: string, data: {
    name: string;
    provider: string;
    model: string;
    parameters: Record<string, any>;
    apiKey?: string;
  }) => Promise<void>;
  editingModel?: ModelConfig | null;
  isLoading?: boolean;
}

const PROVIDERS = [
  { value: "openai", label: "OpenAI" },
  { value: "openai-compatible", label: "OpenAI Compatible" },
  { value: "mock", label: "Mock (Testing)" },
  { value: "custom", label: "Custom" },
];

const PROVIDER_MODELS: Record<string, string[]> = {
  openai: [],
  "openai-compatible": [],
  mock: ["mock-model"],
  custom: [],
};



export function ModelDialog({
  open,
  editingModel,
  ...props
}: ModelDialogProps) {
  const key = `${open ? "open" : "closed"}:${editingModel?.id ?? "new"}`;
  return <ModelDialogForm key={key} open={open} editingModel={editingModel} {...props} />;
}

function ModelDialogForm({
  open,
  onOpenChange,
  onSubmit,
  onUpdate,
  editingModel,
  isLoading,
}: ModelDialogProps) {
  const isEditing = !!editingModel;
  const [name, setName] = useState(() => editingModel?.name ?? "");
  const [provider, setProvider] = useState(() => editingModel?.provider ?? "openai");
  const [model, setModel] = useState(() => editingModel?.model ?? "");
  const [temperature, setTemperature] = useState(() => editingModel?.parameters?.temperature ?? 0.7);
  const [maxTokens, setMaxTokens] = useState(() => editingModel?.parameters?.max_tokens ?? 4096);
  const [baseUrl, setBaseUrl] = useState(() => editingModel?.parameters?.base_url ?? "");
  const [apiKey, setApiKey] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Name is required";
    if (name.trim().length > 200) newErrors.name = "Use 200 characters or fewer";
    if (!provider) newErrors.provider = "Provider is required";
    if (!model.trim()) newErrors.model = "Model is required";
    if (model.trim().length > 100) newErrors.model = "Use 100 characters or fewer";
    if (!isEditing && provider !== "mock" && !apiKey.trim()) newErrors.apiKey = "API Key is required";
    if (apiKey.length > 5000) newErrors.apiKey = "Use 5000 characters or fewer";
    if ((provider === "custom" || provider === "openai-compatible") && !baseUrl.trim()) newErrors.baseUrl = "Base URL is required for custom provider";
    if (temperature < 0 || temperature > 2) newErrors.temperature = "Temperature must be between 0 and 2";
    if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 32768) newErrors.maxTokens = "Max tokens must be an integer from 1 to 32768";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !validateForm()) return;
    setSubmitError(false);
    setSubmitting(true);

    const parameters: Record<string, any> = {
      temperature,
      max_tokens: maxTokens,
    };
    if (baseUrl) parameters.base_url = baseUrl;

    try {
      if (isEditing && editingModel && onUpdate) {
        await onUpdate(editingModel.id, {
          name,
          provider,
          model,
          parameters,
          apiKey: apiKey.trim() || undefined,
        });
        onOpenChange(false);
      } else if (!isEditing) {
        await onSubmit({ name: name.trim(), provider, model: model.trim(), parameters, apiKey: apiKey.trim() });
        onOpenChange(false);
      }
    } catch {
      setSubmitError(true);
    } finally { setSubmitting(false); }
  };

  const availableModels = PROVIDER_MODELS[provider] || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="atlas-model-dialog max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Model" : "Add Model"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="atlas-model-dialog__form space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={errors.name}
                  placeholder="My GPT-4 Model"
                  disabled={isLoading || submitting}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="provider">Provider *</Label>
                <Select value={provider} onValueChange={(value) => { setProvider(value); setModel(""); setBaseUrl(""); setErrors({}); }}>
                  <SelectTrigger id="provider" aria-label="Provider">
                    <SelectValue placeholder="Select provider" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROVIDERS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.provider && <p className="text-sm text-destructive" role="alert">{errors.provider}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="model">Model *</Label>
                {availableModels.length > 0 ? (
                  <Select value={model} onValueChange={setModel}>
                    <SelectTrigger id="model" aria-label="Model">
                      <SelectValue placeholder="Select model" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableModels.map((m) => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="model"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    error={errors.model}
                    placeholder="Provider model identifier"
                    disabled={isLoading || submitting}
                  />
                )}
                {errors.model && <p className="text-sm text-destructive" role="alert">{errors.model}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="temperature">Temperature</Label>
                <Input
                  id="temperature"
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value) || 0)}
                  error={errors.temperature}
                  disabled={isLoading || submitting}
                />
                {errors.temperature && <p className="text-sm text-destructive" role="alert">{errors.temperature}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="maxTokens">Max Tokens</Label>
                <Input
                  id="maxTokens"
                  type="number"
                  step="1"
                  min="1"
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(parseInt(e.target.value) || 0)}
                  error={errors.maxTokens}
                  disabled={isLoading || submitting}
                />
                {errors.maxTokens && <p className="text-sm text-destructive" role="alert">{errors.maxTokens}</p>}
              </div>

              {(provider === "custom" || provider === "openai-compatible") && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="baseUrl">Base URL <span className="text-destructive">*</span></Label>
                  <Input
                    id="baseUrl"
                    type="url"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    error={errors.baseUrl}
                    placeholder="https://api.example.com/v1"
                    disabled={isLoading || submitting}
                  />
                  {errors.baseUrl && <p className="text-sm text-destructive" role="alert">{errors.baseUrl}</p>}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="apiKey">
                API Key {isEditing || provider === "mock" ? "" : <span className="text-destructive">*</span>}
              </Label>
              <PasswordInput
                id="apiKey"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                error={errors.apiKey}
                placeholder={isEditing ? "Leave blank to keep the stored key" : provider === "mock" ? "Not required for local mock" : "Enter provider key"}
                helperText={isEditing ? "Enter a new key to replace the stored key; blank keeps it unchanged." : provider === "mock" ? "No external credential is needed for the local mock provider." : "Write-only credential; it cannot be retrieved after saving."}
                disabled={isLoading || submitting}
              />
              {errors.apiKey && <p className="text-sm text-destructive" role="alert">{errors.apiKey}</p>}
            </div>

            {submitError && <p role="alert" className="text-sm text-destructive">The model could not be saved. Check the fields and project access, then try again.</p>}

            <div className="pt-4 border-t flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading || submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading || submitting}>
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {submitting ? "Saving…" : isEditing ? "Save changes" : "Create"}
              </Button>
            </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
