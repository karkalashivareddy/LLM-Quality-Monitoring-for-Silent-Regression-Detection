"use client";

import {
  useGates,
  useGate,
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
import { Plus, Loader2, ChevronLeft, Edit, Eye, X, ShieldCheck, Clock3, ArrowRight, CircleCheck, TriangleAlert } from "lucide-react";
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
        } else if (formData.metrics.findIndex((other) => other.name.trim().toLowerCase() === metric.name.trim().toLowerCase()) !== index) {
          errors[`metric_${index}_name`] = "Metric names must be unique";
        }
        if (!Number.isFinite(metric.tolerance) || metric.tolerance < 0 || (metric.binary && metric.tolerance > 1)) {
          errors[`metric_${index}_tolerance`] = metric.binary ? "Binary tolerance must be between 0 and 1" : "Tolerance must be non-negative";
        }
      });
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createGate.isPending || updateGate.isPending || !validateForm()) return;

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

      setActionError("Could not save the policy. Check your access and try again.");
    }
  };

  const handleToggleEnabled = async (gate: GatePolicy, enabled: boolean) => {
    try {
      setActionError("");
      await (enabled ? enableGate : disableGate).mutateAsync(gate.id);
      refetch();
    } catch (err) {

      setActionError("Could not update this policy. Check your access and try again.");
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
        <p className="text-destructive">Quality-gate policies could not be loaded.</p><Button variant="outline" className="mt-3" onClick={() => void refetch()}>Retry policies</Button>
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
      <header className="atlas-gate-masthead"><div className="atlas-gate-dial" aria-hidden="true"><span className="atlas-gate-dial__needle" style={{ transform: `rotate(${selectedGate ? (policyList.indexOf(selectedGate) % 5 - 2) * 8 : 0}deg)` }}/></div><div><h1>Quality gates</h1><p>Configure how paired comparison evidence is judged.</p></div><Button onClick={openCreateDialog}><Plus className="mr-2 size-4"/>New policy</Button></header>

      {actionError && <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">{actionError}</div>}

      {policyList.length > 0 && <p className="atlas-gate-count">{policyList.length} on this page · {activePolicyCount} enabled on this page · {gates?.total ?? policyList.length} total policies</p>}

      <div className="grid items-start gap-5 xl:grid-cols-12">
      <Card className="overflow-hidden rounded-none border-border shadow-none xl:col-span-8">
        <CardContent className="p-0">
          {gates?.items.length === 0 ? (
            <div className="atlas-gate-empty p-6">

              <div><p className="font-display text-xl font-semibold">No gate policies yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Create a policy to define metric direction, practical tolerance and statistical requirements for future comparisons. Use New policy above to begin.</p>

              </div>
            </div>
          ) : (
            <>
              <div className="hidden 2xl:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Alpha</TableHead>
                    <TableHead>Target Power</TableHead>
                    <TableHead>Enabled</TableHead>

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
                      className={selectedGate?.id === gate.id ? "cursor-pointer bg-muted/70 hover:bg-muted" : "cursor-pointer hover:bg-muted/50"}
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
              <div className="space-y-3 p-4 2xl:hidden">
                {gates?.items.map((gate) => (
                  <article
                    key={gate.id}
                    className={`rounded-none border p-4 ${selectedGate?.id === gate.id ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><h3 className="font-semibold">{gate.name}</h3><p className="mt-1 text-sm text-muted-foreground">{gate.description || "No description provided."}</p></div>
                      <Badge variant={gate.enabled ? "success" : "secondary"}>{gate.enabled ? "Enabled" : "Disabled"}</Badge>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div><dt className="text-xs text-muted-foreground">Alpha</dt><dd>{gate.alpha}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Target power</dt><dd>{(gate.target_power * 100).toFixed(0)}%</dd></div>

                      <div><dt className="text-xs text-muted-foreground">Created</dt><dd>{formatDate(gate.created_at)}</dd></div>
                    </dl>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setSelectedGateId(gate.id)}>Select policy</Button><Button size="sm" variant="ghost" onClick={() => navigate(`/projects/${projectId}/gates/${gate.id}`)}><Eye className="mr-2 size-4" />Details</Button></div>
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

        {selectedGate && <Card className="rounded-none border-border shadow-none xl:col-span-4">
          <CardHeader className="border-b border-border pb-4"><CardTitle className="flex items-center gap-2 font-display text-xl"><ShieldCheck className="size-5 text-primary" />Rule Builder</CardTitle><p className="text-sm text-muted-foreground">Review the selected policy and its statistical rules.</p></CardHeader>
        <CardContent className="space-y-4 pt-5">
          {selectedGate ? <>
            <div><p className="text-xs text-muted-foreground">Selected policy</p><p className="mt-1 text-lg font-semibold">{selectedGate.name}</p><p className="text-sm text-muted-foreground">{selectedGate.description || "No description provided."}</p></div>
            <div className="rounded-none border border-border bg-muted/30 p-4"><div className="mb-3 flex items-center justify-between"><span className="text-sm font-semibold">Decision settings</span><Badge variant={selectedGate.enabled ? "success" : "secondary"}>{selectedGate.enabled ? "Enabled" : "Disabled"}</Badge></div><div className="grid grid-cols-2 gap-3 text-sm"><div><span className="block text-xs text-muted-foreground">Significance level</span><span className="font-semibold">α = {selectedGate.alpha}</span></div><div><span className="block text-xs text-muted-foreground">Target power</span><span className="font-semibold">{(selectedGate.target_power * 100).toFixed(0)}%</span></div></div></div>
            <div className="space-y-2">{selectedGate.metrics.map((metric) => <div key={metric.name} className="flex items-center justify-between gap-3 rounded-none border border-border px-3 py-2.5"><span className="truncate text-sm font-medium">{metric.name}</span><span className="shrink-0 text-sm text-muted-foreground">Tolerance {metric.tolerance}</span></div>)}</div>
            <Button className="w-full rounded-none" onClick={() => openEditDialog(selectedGate)}><Edit className="mr-2 size-4" />Edit Policy</Button>
          </> : <div className="rounded-none border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Create a policy to configure its rules.</div>}
        </CardContent>
      </Card>}
      </div>

      {policyList.length > 0 && <div className="grid gap-5 xl:grid-cols-12">
        <Card className={`overflow-hidden rounded-none border-border shadow-none ${latestPolicyDecision ? "xl:col-span-7" : "xl:col-span-12"}`}>
          <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4"><CardTitle className="flex items-center gap-2 font-display text-xl"><Clock3 className="size-5 text-primary" />Recent Gate Decisions</CardTitle><Button variant="ghost" size="sm" onClick={() => navigate(`/projects/${projectId}/comparisons`)}>View comparisons <ArrowRight className="ml-2 size-4" /></Button></CardHeader>
          <CardContent className="p-0">
            {recentDecisions.length ? <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Policy</TableHead><TableHead>Result</TableHead><TableHead>Decision summary</TableHead></TableRow></TableHeader><TableBody>{recentDecisions.map((decision) => { const policy = policyList.find((gate) => gate.id === decision.gate_policy_id); return <TableRow key={decision.id}><TableCell className="whitespace-nowrap">{formatDate(decision.created_at)}</TableCell><TableCell className="max-w-40 truncate">{policy?.name ?? "Policy"}</TableCell><TableCell><Badge variant={decision.verdict === "REGRESSION" ? "destructive" : decision.verdict === "INCONCLUSIVE" ? "warning" : decision.verdict === "PASS" || decision.verdict === "IMPROVEMENT" ? "success" : "outline"}>{decision.verdict}</Badge></TableCell><TableCell className="max-w-64 truncate text-muted-foreground">{decision.summary}</TableCell></TableRow>; })}</TableBody></Table></div> : <div className="p-8 text-sm text-muted-foreground">No comparison decisions are linked to a gate policy yet. Create a comparison with a policy to see its recorded result here.</div>}
          </CardContent>
        </Card>
        {latestPolicyDecision && <Card className="rounded-none border-border shadow-none xl:col-span-5">
          <CardHeader className="border-b border-border pb-4"><CardTitle className="flex items-center gap-2 font-display text-xl"><ShieldCheck className="size-5 text-primary" />Latest linked decision</CardTitle><p className="text-sm text-muted-foreground">A recorded comparison result, not a release approval.</p></CardHeader>
          <CardContent className="space-y-4 pt-5">{latestPolicyDecision ? <><div className="flex items-center justify-between gap-3"><span className="font-semibold">{selectedGate?.name}</span><Badge variant={latestPolicyDecision.verdict === "REGRESSION" ? "destructive" : latestPolicyDecision.verdict === "INCONCLUSIVE" ? "warning" : latestPolicyDecision.verdict === "PASS" || latestPolicyDecision.verdict === "IMPROVEMENT" ? "success" : "outline"}>{latestPolicyDecision.verdict}</Badge></div><p className="text-sm text-muted-foreground">{latestPolicyDecision.summary}</p><div className="space-y-2">{latestPolicyDecision.metrics.map((metric) => <div key={metric.name} className="flex items-center justify-between gap-3 border-b border-border pb-2 text-sm"><span className="flex items-center gap-2"><CircleCheck className="size-4 text-primary" />{metric.name}</span><span className="font-mono">Δ {metric.diff.toFixed(4)} · p {metric.adjusted_p_value.toFixed(4)}</span></div>)}</div><Button variant="outline" className="w-full rounded-none" onClick={() => navigate(`/projects/${projectId}/comparisons/${latestPolicyDecision.id}`)}>Open comparison <ArrowRight className="ml-2 size-4" /></Button></> : <div className="rounded-none border border-dashed border-border p-8 text-center"><TriangleAlert className="mx-auto mb-3 size-6 text-amber-600" /><p className="font-medium">No linked decision available</p><p className="mt-1 text-sm text-muted-foreground">Run a paired comparison using this policy to see real evaluation evidence here.</p></div>}</CardContent>
        </Card>}
      </div>}

      <Dialog open={showCreateDialog} onOpenChange={(value) => { if (!createGate.isPending && !updateGate.isPending) setShowCreateDialog(value); }}>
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
                      helperText={metric.binary ? "Fraction from 0 to 1" : "Difference in metric units"}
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

            {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={createGate.isPending || updateGate.isPending} onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createGate.isPending || updateGate.isPending} loading={createGate.isPending || updateGate.isPending}>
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
  const { data: gate, isLoading, isError, refetch } = useGate(projectId!, gateId!);
  const [actionError, setActionError] = useState("");
  const disableGate = useDisableGate(projectId!);
  const enableGate = useEnableGate(projectId!);
  if (isLoading) return <div className="grid h-48 place-items-center" role="status"><Loader2 className="size-6 animate-spin text-primary"/><span className="sr-only">Loading policy</span></div>;
  if (isError || !gate) return <div className="atlas-gate-unavailable" role="alert"><h1>Policy unavailable</h1><p>This policy could not be loaded in the current project.</p><Button variant="outline" onClick={() => void refetch()}>Retry</Button><Button variant="ghost" onClick={() => navigate(`/projects/${projectId}/gates`)}>Back to policies</Button></div>;
  const toggle = async () => { if (disableGate.isPending || enableGate.isPending) return; setActionError(""); try { await (gate.enabled ? disableGate : enableGate).mutateAsync(gate.id); await refetch(); } catch { setActionError("The policy status could not be changed. Try again."); } };
  return <div className="atlas-gate-detail"><Button variant="ghost" onClick={() => navigate(`/projects/${projectId}/gates`)}><ChevronLeft className="mr-1 size-4"/>Policies</Button><header className="atlas-gate-detail__header"><div><h1>{gate.name}</h1><p>{gate.description || "No description supplied"}</p></div><Badge variant="outline">{gate.enabled ? "Enabled" : "Disabled"}</Badge></header>{actionError && <p role="alert" className="atlas-gate-error">{actionError}</p>}<section className="atlas-gate-detail__body"><div><h2>Decision parameters</h2><dl><div><dt>Significance level</dt><dd>α {gate.alpha}</dd></div><div><dt>Target power</dt><dd>{gate.target_power}</dd></div><div><dt>Created</dt><dd>{gate.created_at ? formatDate(gate.created_at) : "Unavailable"}</dd></div></dl><p>Configured values define a policy. They do not show a measured outcome.</p></div><div><h2>Metric rules</h2><ul>{gate.metrics.map((metric) => <li key={metric.name}><strong>{metric.name}</strong><span>{metric.binary ? "Binary" : "Continuous"} · {metric.higher_is_better ? "Higher is better" : "Lower is better"}</span><span>Tolerance {metric.tolerance}{metric.binary ? " (fraction)" : " (metric units)"}</span></li>)}</ul></div></section><div className="atlas-gate-detail__actions"><Button variant="outline" disabled={disableGate.isPending || enableGate.isPending} onClick={() => void toggle()}>{gate.enabled ? "Disable policy" : "Enable policy"}</Button><p>Status changes affect whether this policy can be selected for future comparisons; existing reports retain their recorded result.</p></div></div>;
}
