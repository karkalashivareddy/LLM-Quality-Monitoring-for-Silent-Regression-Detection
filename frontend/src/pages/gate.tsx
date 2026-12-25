"use client";

import {
  useGates,
  useCreateGate,
  useUpdateGate,
  useDisableGate,
  useEnableGate,
  useComparisons,
  type GatePolicy,
  type PaginatedResponse,
} from "@/api/hooks";
import { useParams, useNavigate } from "react-router-dom";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Plus, Loader2, ChevronLeft, Edit, Copy, Eye, X, ShieldCheck, SlidersHorizontal, Clock3, ArrowRight, CircleCheck, TriangleAlert } from "lucide-react";
import { useState, useCallback } from "react";
import { formatDate } from "@/lib/utils";

const DEFAULT_ALPHA = 0.05;
const DEFAULT_TARGET_POWER = 0.8;

interface MetricFormRow {
  name: string;
  binary: boolean;
  tolerance: number;
  higherIsBetter: boolean;
}

export function GatesListPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingGate, setEditingGate] = useState<GatePolicy | null>(null);

  const { data: gatesData, isLoading, error, refetch } = useGates(projectId!, page, 20);
  const { data: comparisonData } = useComparisons(projectId!, 1, 50);
  const createGate = useCreateGate(projectId!);
  const updateGate = useUpdateGate(projectId!);
  const disableGate = useDisableGate(projectId!);
  const enableGate = useEnableGate(projectId!);

  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    alpha: number;
    target_power: number;
    metrics: MetricFormRow[];
  }>({
    name: "",
    description: "",
    alpha: DEFAULT_ALPHA,
    target_power: DEFAULT_TARGET_POWER,
    metrics: [{ name: "", binary: false, tolerance: 0, higherIsBetter: true }],
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [selectedGateId, setSelectedGateId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const resetForm = useCallback(() => {
    setFormData({
      name: "",
      description: "",
      alpha: DEFAULT_ALPHA,
      target_power: DEFAULT_TARGET_POWER,
      metrics: [{ name: "", binary: false, tolerance: 0, higherIsBetter: true }],
    });
    setFormErrors({});
    setEditingGate(null);
  }, []);

  const openCreateDialog = () => {
    resetForm();
    setShowCreateDialog(true);
  };

  const openEditDialog = (gate: GatePolicy) => {
    setEditingGate(gate);
    setFormData({
      name: gate.name,
      description: gate.description,
      alpha: gate.alpha,
      target_power: gate.target_power,
      metrics: gate.metrics.map((m) => ({
        name: m.name,
        binary: m.binary,
        tolerance: m.tolerance,
        higherIsBetter: m.higher_is_better,
      })),
    });
    setFormErrors({});
    setShowCreateDialog(true);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = "Name is required";
    }
    if (!Number.isFinite(formData.alpha) || formData.alpha <= 0 || formData.alpha >= 1) {
      errors.alpha = "Alpha must be between 0 and 1";
    }
    if (!Number.isFinite(formData.target_power) || formData.target_power <= 0 || formData.target_power >= 1) {
      errors.target_power = "Target power must be between 0 and 1";
    }
    if (formData.metrics.length === 0) {
      errors.metrics = "At least one metric is required";
    } else {
      formData.metrics.forEach((metric, index) => {
        if (!metric.name.trim()) {
          errors[`metric_${index}_name`] = "Metric name is required";
        }
        if (!Number.isFinite(metric.tolerance) || metric.tolerance < 0) {
          errors[`metric_${index}_tolerance`] = "Tolerance must be non-negative";
        }
      });
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      name: formData.name,
      description: formData.description,
      alpha: formData.alpha,
      target_power: formData.target_power,
      metrics: formData.metrics.map((m) => ({
        name: m.name,
        binary: m.binary,
        tolerance: m.tolerance,
        higher_is_better: m.higherIsBetter,
      })),
    };

    try {
      setActionError("");
      if (editingGate) {
        await updateGate.mutateAsync({ id: editingGate.id, ...payload });
      } else {
        await createGate.mutateAsync(payload);
      }
      setShowCreateDialog(false);
      resetForm();
      refetch();
    } catch (err) {
      console.error("Failed to save gate policy:", err);
      setActionError("Could not save the policy. Check your access and try again.");
    }
  };

  const handleToggleEnabled = async (gate: GatePolicy, enabled: boolean) => {
    try {
      setActionError("");
      await (enabled ? enableGate : disableGate).mutateAsync(gate.id);
      refetch();
    } catch (err) {
      console.error("Failed to disable gate policy:", err);
      setActionError("Could not update this policy. Check your access and try again.");
    }
  };

  const handleCreateNewVersion = async (gate: GatePolicy) => {
    const newVersionData = {
      name: `${gate.name} (v${(gate as any).version ? (gate as any).version + 1 : 2})`,
      description: gate.description,
      alpha: gate.alpha,
      target_power: gate.target_power,
      metrics: gate.metrics,
    };
    try {
      await createGate.mutateAsync(newVersionData);
      refetch();
    } catch (err) {
      console.error("Failed to create new version:", err);
    }
  };

  const addMetric = () => {
    setFormData((prev) => ({
      ...prev,
      metrics: [...prev.metrics, { name: "", binary: false, tolerance: 0, higherIsBetter: true }],
    }));
  };

  const removeMetric = (index: number) => {
    if (formData.metrics.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      metrics: prev.metrics.filter((_, i) => i !== index),
    }));
  };

  const updateMetric = (index: number, field: keyof MetricFormRow, value: any) => {
    setFormData((prev) => ({
      ...prev,
      metrics: prev.metrics.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
    }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load gate policies</p>
      </div>
    );
  }

  const gates = gatesData as PaginatedResponse<GatePolicy> | undefined;
  const policyList = gates?.items ?? [];
  const selectedGate = policyList.find((gate) => gate.id === selectedGateId) ?? policyList[0];
  const activePolicyCount = policyList.filter((gate) => gate.enabled).length;
  const recentDecisions = (comparisonData?.items ?? []).filter((comparison) => comparison.gate_policy_id).slice(0, 5);
  const latestPolicyDecision = selectedGate ? recentDecisions.find((comparison) => comparison.gate_policy_id === selectedGate.id) : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Quality engineering for generative AI</p>
          <h1 className="text-4xl font-display font-semibold tracking-tight">Quality Gates</h1>
          <p className="mt-1 text-muted-foreground">Define pass/fail policies for releases and regression detection.</p>
        </div>
        <Button className="rounded-xl shadow-lg shadow-primary/20" onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          New Gate Policy
        </Button>
      </div>

      {actionError && <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">{actionError}</div>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="overflow-hidden rounded-2xl border-violet-100 shadow-sm"><CardContent className="flex items-center gap-4 p-5"><span className="grid size-12 place-items-center rounded-xl bg-violet-100 text-violet-700"><ShieldCheck className="size-6" /></span><div><p className="text-sm text-muted-foreground">Policies on this page</p><p className="font-display text-3xl font-semibold">{policyList.length}<span className="ml-2 text-sm font-sans font-normal text-muted-foreground">of {gates?.total ?? policyList.length}</span></p></div></CardContent></Card>
        <Card className="overflow-hidden rounded-2xl border-violet-100 shadow-sm"><CardContent className="flex items-center gap-4 p-5"><span className="grid size-12 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck className="size-6" /></span><div><p className="text-sm text-muted-foreground">Active policies</p><p className="font-display text-3xl font-semibold">{activePolicyCount}</p></div></CardContent></Card>
        <Card className="overflow-hidden rounded-2xl border-violet-100 shadow-sm"><CardContent className="flex items-center gap-4 p-5"><span className="grid size-12 place-items-center rounded-xl bg-amber-50 text-amber-700"><SlidersHorizontal className="size-6" /></span><div><p className="text-sm text-muted-foreground">Configured metrics</p><p className="font-display text-3xl font-semibold">{selectedGate?.metrics.length ?? 0}</p></div></CardContent></Card>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-12">
      <Card className="overflow-hidden rounded-2xl border-violet-100 shadow-sm xl:col-span-8">
        <CardContent className="p-0">
          {gates?.items.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-muted-foreground">No gate policies yet</p>
              <Button variant="outline" className="mt-4" onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Create Gate Policy
              </Button>
            </div>
          ) : (
            <>
              <div className="hidden xl:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Alpha</TableHead>
                    <TableHead>Target Power</TableHead>
                    <TableHead>Enabled</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gates?.items.map((gate) => (
                    <TableRow
                      key={gate.id}
                      onClick={() => setSelectedGateId(gate.id)}
                      aria-selected={selectedGate?.id === gate.id}
                      className={selectedGate?.id === gate.id ? "cursor-pointer bg-violet-50/80 hover:bg-violet-50" : "cursor-pointer hover:bg-violet-50/50"}
                    >
                      <TableCell className="font-medium">{gate.name}</TableCell>
                      <TableCell className="text-muted-foreground max-w-[200px] truncate">
                        {gate.description || "—"}
                      </TableCell>
                      <TableCell>{gate.alpha}</TableCell>
                      <TableCell>{gate.target_power}</TableCell>
                      <TableCell>
                        <Switch
                          checked={gate.enabled}
                          onCheckedChange={(checked) => {
                            handleToggleEnabled(gate, checked);
                          }}
                          disabled={disableGate.isPending || enableGate.isPending}
                          aria-label={`${gate.enabled ? "Disable" : "Enable"} ${gate.name}`}
                        />
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{(gate as any).version || 1}</Badge>
                      </TableCell>
                      <TableCell>{formatDate(gate.created_at)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditDialog(gate);
                            }}
                            aria-label="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCreateNewVersion(gate);
                            }}
                            aria-label="Create new version"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => navigate(`/projects/${projectId}/gates/${gate.id}`)}
                            aria-label="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
              <div className="space-y-3 p-4 xl:hidden">
                {gates?.items.map((gate) => (
                  <article
                    key={gate.id}
                    className={`rounded-xl border p-4 ${selectedGate?.id === gate.id ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><h3 className="font-semibold">{gate.name}</h3><p className="mt-1 text-sm text-muted-foreground">{gate.description || "No description provided."}</p></div>
                      <Badge variant={gate.enabled ? "success" : "secondary"}>{gate.enabled ? "Enabled" : "Disabled"}</Badge>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div><dt className="text-xs text-muted-foreground">Alpha</dt><dd>{gate.alpha}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Target power</dt><dd>{(gate.target_power * 100).toFixed(0)}%</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Version</dt><dd>{(gate as any).version || 1}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Created</dt><dd>{formatDate(gate.created_at)}</dd></div>
                    </dl>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <Button size="sm" variant="outline" onClick={() => navigate(`/projects/${projectId}/gates/${gate.id}`)}><Eye className="mr-2 size-4" />View policy</Button>
                      <Switch checked={gate.enabled} onCheckedChange={(checked) => handleToggleEnabled(gate, checked)} disabled={disableGate.isPending || enableGate.isPending} aria-label={`${gate.enabled ? "Disable" : "Enable"} ${gate.name}`} />
                    </div>
                  </article>
                ))}
              </div>

              {gates && gates.pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    Page {gates.page} of {gates.pages} ({gates.total} total)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={gates.page === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={gates.page === gates.pages}
                      onClick={() => setPage((p) => Math.min(gates.pages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-violet-100 shadow-sm xl:col-span-4">
        <CardHeader className="border-b border-violet-100 pb-4"><CardTitle className="flex items-center gap-2 font-display text-xl"><ShieldCheck className="size-5 text-primary" />Rule Builder</CardTitle><p className="text-sm text-muted-foreground">Review the selected policy and its statistical rules.</p></CardHeader>
        <CardContent className="space-y-4 pt-5">
          {selectedGate ? <>
            <div><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Selected policy</p><p className="mt-1 text-lg font-semibold">{selectedGate.name}</p><p className="text-sm text-muted-foreground">{selectedGate.description || "No description provided."}</p></div>
            <div className="rounded-xl border border-violet-100 bg-violet-50/50 p-4"><div className="mb-3 flex items-center justify-between"><span className="text-sm font-semibold">Decision settings</span><Badge variant={selectedGate.enabled ? "success" : "secondary"}>{selectedGate.enabled ? "Active" : "Disabled"}</Badge></div><div className="grid grid-cols-2 gap-3 text-sm"><div><span className="block text-xs text-muted-foreground">Significance level</span><span className="font-semibold">α = {selectedGate.alpha}</span></div><div><span className="block text-xs text-muted-foreground">Target power</span><span className="font-semibold">{(selectedGate.target_power * 100).toFixed(0)}%</span></div></div></div>
            <div className="space-y-2">{selectedGate.metrics.map((metric) => <div key={metric.name} className="flex items-center justify-between gap-3 rounded-lg border border-violet-100 px-3 py-2.5"><span className="truncate text-sm font-medium">{metric.name}</span><span className="shrink-0 text-sm text-muted-foreground">{metric.higher_is_better ? "≥" : "≤"} {metric.tolerance}</span></div>)}</div>
            <Button className="w-full rounded-xl" onClick={() => openEditDialog(selectedGate)}><Edit className="mr-2 size-4" />Edit Policy</Button>
          </> : <div className="rounded-xl border border-dashed border-violet-200 p-8 text-center text-sm text-muted-foreground">Create a policy to configure its rules.</div>}
        </CardContent>
      </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <Card className="overflow-hidden rounded-2xl border-violet-100 shadow-sm xl:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between border-b border-violet-100 pb-4"><CardTitle className="flex items-center gap-2 font-display text-xl"><Clock3 className="size-5 text-primary" />Recent Gate Decisions</CardTitle><Button variant="ghost" size="sm" onClick={() => navigate(`/projects/${projectId}/comparisons`)}>View comparisons <ArrowRight className="ml-2 size-4" /></Button></CardHeader>
          <CardContent className="p-0">
            {recentDecisions.length ? <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Policy</TableHead><TableHead>Result</TableHead><TableHead>Decision summary</TableHead></TableRow></TableHeader><TableBody>{recentDecisions.map((decision) => { const policy = policyList.find((gate) => gate.id === decision.gate_policy_id); return <TableRow key={decision.id}><TableCell className="whitespace-nowrap">{formatDate(decision.created_at)}</TableCell><TableCell className="max-w-40 truncate">{policy?.name ?? "Policy"}</TableCell><TableCell><Badge variant={decision.verdict === "REGRESSION" ? "destructive" : decision.verdict === "INCONCLUSIVE" ? "warning" : "success"}>{decision.verdict}</Badge></TableCell><TableCell className="max-w-64 truncate text-muted-foreground">{decision.summary}</TableCell></TableRow>; })}</TableBody></Table></div> : <div className="p-8 text-sm text-muted-foreground">No comparison decisions are linked to a gate policy yet. Create a comparison with a policy to see its recorded result here.</div>}
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-violet-100 shadow-sm xl:col-span-5">
          <CardHeader className="border-b border-violet-100 pb-4"><CardTitle className="flex items-center gap-2 font-display text-xl"><ShieldCheck className="size-5 text-primary" />Release Readiness</CardTitle><p className="text-sm text-muted-foreground">Latest recorded comparison for the selected policy.</p></CardHeader>
          <CardContent className="space-y-4 pt-5">{latestPolicyDecision ? <><div className="flex items-center justify-between gap-3"><span className="font-semibold">{selectedGate?.name}</span><Badge variant={latestPolicyDecision.verdict === "REGRESSION" ? "destructive" : latestPolicyDecision.verdict === "INCONCLUSIVE" ? "warning" : "success"}>{latestPolicyDecision.verdict}</Badge></div><p className="text-sm text-muted-foreground">{latestPolicyDecision.summary}</p><div className="space-y-2">{latestPolicyDecision.metrics.map((metric) => <div key={metric.name} className="flex items-center justify-between gap-3 border-b border-violet-100 pb-2 text-sm"><span className="flex items-center gap-2"><CircleCheck className="size-4 text-violet-600" />{metric.name}</span><span className="font-mono">Δ {metric.diff.toFixed(4)} · p {metric.adjusted_p_value.toFixed(4)}</span></div>)}</div><Button variant="outline" className="w-full rounded-xl" onClick={() => navigate(`/projects/${projectId}/comparisons/${latestPolicyDecision.id}`)}>Open comparison <ArrowRight className="ml-2 size-4" /></Button></> : <div className="rounded-xl border border-dashed border-violet-200 p-8 text-center"><TriangleAlert className="mx-auto mb-3 size-6 text-amber-600" /><p className="font-medium">No readiness result available</p><p className="mt-1 text-sm text-muted-foreground">Run a paired comparison using this policy to see real evaluation evidence here.</p></div>}</CardContent>
        </Card>
      </div>

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingGate ? "Edit Gate Policy" : "Create Gate Policy"}</DialogTitle>
            <DialogDescription>
              Configure a quality gate policy to detect regressions in model evaluations.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="Name"
                placeholder="e.g., Regression Detection v1"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                error={formErrors.name}
                required
              />
              <Input
                label="Alpha"
                type="number"
                step="0.01"
                min="0.01"
                max="0.99"
                value={formData.alpha}
                onChange={(e) => setFormData({ ...formData, alpha: parseFloat(e.target.value) })}
                error={formErrors.alpha}
                helperText="Significance level (default 0.05)"
              />
              <Input
                label="Target Power"
                type="number"
                step="0.01"
                min="0.01"
                max="0.99"
                value={formData.target_power}
                onChange={(e) => setFormData({ ...formData, target_power: parseFloat(e.target.value) })}
                error={formErrors.target_power}
                helperText="Statistical power target (default 0.8)"
              />
            </div>
            <Input
              label="Description"
              placeholder="Optional description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="md:col-span-2"
            />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">Metrics</h3>
                <Button type="button" variant="outline" size="sm" onClick={addMetric}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Metric
                </Button>
              </div>
              {formData.metrics.map((metric, index) => (
                <Card key={index} className="p-4">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1">
                      <Input
                        label="Metric Name"
                        placeholder="e.g., accuracy, latency, token_count"
                        value={metric.name}
                        onChange={(e) => updateMetric(index, "name", e.target.value)}
                        error={formErrors[`metric_${index}_name`]}
                        required
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMetric(index)}
                      disabled={formData.metrics.length <= 1}
                      aria-label="Remove metric"
                    >
                      <X className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                  <div className="grid gap-4 md:grid-cols-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`metric_${index}_binary`}
                        checked={metric.binary}
                        onCheckedChange={(checked) => updateMetric(index, "binary", checked)}
                      />
                      <Label htmlFor={`metric_${index}_binary`} className="cursor-pointer">
                        Binary metric
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={`metric_${index}_higherIsBetter`}
                        checked={metric.higherIsBetter}
                        onCheckedChange={(checked) => updateMetric(index, "higherIsBetter", checked)}
                      />
                      <Label htmlFor={`metric_${index}_higherIsBetter`} className="cursor-pointer">
                        Higher is better
                      </Label>
                    </div>
                    <Input
                      label="Tolerance"
                      type="number"
                      step="0.01"
                      min="0"
                      value={metric.tolerance}
                      onChange={(e) => updateMetric(index, "tolerance", parseFloat(e.target.value))}
                      error={formErrors[`metric_${index}_tolerance`]}
                      helperText="Acceptable difference"
                    />
                    <div />
                  </div>
                </Card>
              ))}
              {formErrors.metrics && (
                <p className="text-sm text-destructive" role="alert">
                  {formErrors.metrics}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={createGate.isPending || updateGate.isPending}>
                {editingGate ? "Save Changes" : "Create Gate Policy"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function GatePage() {
  const { projectId, gateId } = useParams<{ projectId: string; gateId: string }>();
  const navigate = useNavigate();
  const disableGate = useDisableGate(projectId!);
  const createGate = useCreateGate(projectId!);

  const { data: gate, isLoading, error, refetch } = useGates(projectId!, 1, 1);
  const gateData = gate?.items.find((g) => g.id === gateId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !gateData) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Gate policy not found</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate(-1)}>
          <ChevronLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>
    );
  }

  const handleDisable = async () => {
    try {
      await disableGate.mutateAsync(gateData.id);
      refetch();
    } catch (err) {
      console.error("Failed to disable gate policy:", err);
    }
  };

  const handleCreateNewVersion = async () => {
    try {
      await createGate.mutateAsync({
        name: `${gateData.name} (v${(gateData as any).version ? (gateData as any).version + 1 : 2})`,
        description: gateData.description,
        alpha: gateData.alpha,
        target_power: gateData.target_power,
        metrics: gateData.metrics,
      });
      refetch();
    } catch (err) {
      console.error("Failed to create new version:", err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back to quality gates">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold">{gateData.name}</h1>
          <p className="text-muted-foreground">{gateData.description || "No description"}</p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant={gateData.enabled ? "success" : "outline"} className="gap-1">
            {gateData.enabled ? <CircleCheck className="size-3" aria-hidden="true" /> : <TriangleAlert className="size-3" aria-hidden="true" />}
            {gateData.enabled ? "Enabled" : "Disabled"}
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="config" className="space-y-4">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="config">Configuration</TabsTrigger>
          <TabsTrigger value="metrics">Metrics ({gateData.metrics.length})</TabsTrigger>
          <TabsTrigger value="versions">Version History</TabsTrigger>
        </TabsList>

        <TabsContent value="config">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Alpha</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{gateData.alpha}</div>
                <p className="text-xs text-muted-foreground">Significance level</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Target Power</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{gateData.target_power}</div>
                <p className="text-xs text-muted-foreground">Statistical power target</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Version</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{(gateData as any).version || 1}</div>
                <p className="text-xs text-muted-foreground">Current version</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Created</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold">{formatDate(gateData.created_at)}</div>
                <p className="text-xs text-muted-foreground">Creation date</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Metrics Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Higher is Better</TableHead>
                      <TableHead>Tolerance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {gateData.metrics.map((metric) => (
                      <TableRow key={metric.name}>
                        <TableCell className="font-medium">{metric.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={metric.binary ? "bg-primary/10 text-primary" : ""}>
                            {metric.binary ? "Binary" : "Continuous"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {metric.higher_is_better ? (
                            <Badge variant="success" className="gap-1"><CircleCheck className="size-3" aria-hidden="true" />Yes</Badge>
                          ) : (
                            <Badge variant="outline">No</Badge>
                          )}
                        </TableCell>
                        <TableCell>{metric.tolerance}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="space-y-3 md:hidden">
                {gateData.metrics.map((metric) => (
                  <dl key={metric.name} className="grid grid-cols-2 gap-4 rounded-md border bg-card p-4">
                    <div className="min-w-0">
                      <dt className="text-sm text-muted-foreground">Name</dt>
                      <dd className="mt-1 break-words font-medium">{metric.name}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-muted-foreground">Type</dt>
                      <dd className="mt-1">
                        <Badge variant="outline">{metric.binary ? "Binary" : "Continuous"}</Badge>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-muted-foreground">Higher is Better</dt>
                      <dd className="mt-1">
                        {metric.higher_is_better ? (
                          <Badge variant="success" className="gap-1"><CircleCheck className="size-3" aria-hidden="true" />Yes</Badge>
                        ) : (
                          <Badge variant="outline">No</Badge>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-muted-foreground">Tolerance</dt>
                      <dd className="mt-1 font-mono">{metric.tolerance}</dd>
                    </div>
                  </dl>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metrics">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {gateData.metrics.map((metric) => (
              <Card key={metric.name}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    {metric.name}
                    <Badge variant="outline" className="text-xs">
                      {metric.binary ? "Binary" : "Continuous"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="text-xs text-muted-foreground">Higher is Better</div>
                      <div className="text-lg font-bold">
                        {metric.higher_is_better ? "Yes" : "No"}
                      </div>
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <div className="text-xs text-muted-foreground">Tolerance</div>
                      <div className="text-lg font-bold">{metric.tolerance}</div>
                    </div>
                  </div>
                  <div className="p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground">
                    Metric: {metric.name} · Type: {metric.binary ? "Binary" : "Continuous"} · Higher is better:{" "}
                    {metric.higher_is_better ? "Yes" : "No"} · Tolerance: {metric.tolerance}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="versions">
          <Card>
            <CardHeader>
              <CardTitle>Version History</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">Current Version (v{(gateData as any).version || 1})</div>
                      <div className="text-sm text-muted-foreground">Created: {formatDate(gateData.created_at)}</div>
                    </div>
                    <Badge variant="success">Active</Badge>
                  </div>
                  <div className="mt-3 text-sm text-muted-foreground">
                    {gateData.metrics.length} metrics · Alpha: {gateData.alpha} · Target Power: {gateData.target_power}
                  </div>
                </div>
                <div className="text-center py-8 text-muted-foreground">
                  <p>No previous versions available</p>
                  <p className="text-sm mt-1">Create a new version to start tracking history</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {gateData.enabled && (
                <Button variant="destructive" onClick={handleDisable} className="w-full justify-start gap-2">
                  Disable Gate Policy
                </Button>
              )}
              <Button variant="outline" onClick={handleCreateNewVersion} className="w-full justify-start gap-2">
                <Copy className="mr-2 h-4 w-4" />
                Create New Version
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
