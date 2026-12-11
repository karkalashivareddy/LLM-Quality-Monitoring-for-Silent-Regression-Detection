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
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-4", "gpt-3.5-turbo"],
  "openai-compatible": [],
  mock: ["mock-model"],
  custom: [],
};



export function ModelDialog({
  open,
  onOpenChange,
  onSubmit,
  onUpdate,
  editingModel,
  isLoading,
}: ModelDialogProps) {
  const isEditing = !!editingModel;
  const [name, setName] = useState("");
  const [provider, setProvider] = useState("openai");
  const [model, setModel] = useState("");
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (editingModel) {
      setName(editingModel.name);
      setProvider(editingModel.provider);
      setModel(editingModel.model);
      setTemperature(editingModel.parameters?.temperature ?? 0.7);
      setMaxTokens(editingModel.parameters?.max_tokens ?? 4096);
      setBaseUrl(editingModel.parameters?.base_url ?? "");
      setApiKey(""); // Never populate the API key
      setErrors({});
    } else {
      setName("");
      setProvider("openai");
      setModel("");
      setTemperature(0.7);
      setMaxTokens(4096);
      setBaseUrl("");
      setApiKey("");
      setErrors({});
    }
  }, [editingModel, open]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "Name is required";
    if (!provider) newErrors.provider = "Provider is required";
    if (!model.trim()) newErrors.model = "Model is required";
    if (!isEditing && !apiKey.trim()) newErrors.apiKey = "API Key is required";
    if (provider === "custom" && !baseUrl.trim()) newErrors.baseUrl = "Base URL is required for custom provider";
    if (temperature < 0 || temperature > 2) newErrors.temperature = "Temperature must be between 0 and 2";
    if (maxTokens < 1) newErrors.maxTokens = "Max tokens must be at least 1";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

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
          apiKey: apiKey || undefined,
        });
      } else if (!isEditing) {
        await onSubmit({ name, provider, model, parameters, apiKey });
      }
    } catch (err) {
      console.error("Failed to save model:", err);
    }
  };

  const availableModels = PROVIDER_MODELS[provider] || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Model" : "Add Model"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="p-0 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={errors.name}
                  placeholder="My GPT-4 Model"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="provider">Provider *</Label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger id="provider">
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
                    <SelectTrigger id="model">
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
                    placeholder="e.g., gpt-4o, claude-3-opus"
                    disabled={isLoading}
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
                  disabled={isLoading}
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
                  disabled={isLoading}
                />
                {errors.maxTokens && <p className="text-sm text-destructive" role="alert">{errors.maxTokens}</p>}
              </div>

              {(provider === "custom" || provider === "openai-compatible") && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="baseUrl">Base URL {provider === "custom" && <span className="text-destructive">*</span>}</Label>
                  <Input
                    id="baseUrl"
                    type="url"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    error={errors.baseUrl}
                    placeholder="https://api.example.com/v1"
                    disabled={isLoading}
                  />
                  {errors.baseUrl && <p className="text-sm text-destructive" role="alert">{errors.baseUrl}</p>}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="apiKey">
                API Key {isEditing ? "" : <span className="text-destructive">*</span>}
              </Label>
              <PasswordInput
                id="apiKey"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                error={errors.apiKey}
                placeholder={isEditing ? "Leave blank to keep current key" : "sk-..."}
                helperText={isEditing ? "Enter a new key to rotate, or leave blank to keep the current one" : "This will be encrypted and stored securely"}
                disabled={isLoading}
              />
              {errors.apiKey && <p className="text-sm text-destructive" role="alert">{errors.apiKey}</p>}
            </div>

            <div className="pt-4 border-t flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {isEditing ? "Update" : "Create"}
              </Button>
            </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
