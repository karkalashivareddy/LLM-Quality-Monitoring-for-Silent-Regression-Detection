"use client";

import { Link, useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useState, useMemo, useCallback } from "react";
import { Loader2, ChevronLeft, AlertTriangle, Bell, Check, X, Filter, ChevronDown } from "lucide-react";
import { useAlerts, useAlert, useAcknowledgeAlert } from "@/api/hooks";
import type { Alert } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableFooter } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectSeparator } from "@/components/ui/select";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter } from "@/components/ui/drawer";

import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { formatDate, cn } from "@/lib/utils";

const SEVERITY_OPTIONS = [
  { value: "CRITICAL", label: "Critical" },
  { value: "WARNING", label: "Warning" },
  { value: "INFO", label: "Info" },
];

void SEVERITY_OPTIONS;
const _TYPE_OPTIONS_UNUSED = [
  { value: "REGRESSION_DETECTED", label: "Regression Detected" },
  { value: "INCONCLUSIVE", label: "Inconclusive" },
  { value: "IMPROVEMENT", label: "Improvement" },
];
void _TYPE_OPTIONS_UNUSED;

function getSeverityBadgeVariant(severity: string): "destructive" | "warning" | "default" {
  switch (severity) {
    case "CRITICAL":
      return "destructive";
    case "WARNING":
      return "warning";
    default:
      return "default";
  }
}

function getTypeBadgeVariant(type: string): "destructive" | "warning" | "success" | "default" {
  switch (type) {
    case "REGRESSION_DETECTED":
      return "destructive";
    case "INCONCLUSIVE":
      return "warning";
    case "IMPROVEMENT":
      return "success";
    default:
      return "default";
  }
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function AlertsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedPage = Number(searchParams.get("page"));
  const requestedSize = Number(searchParams.get("size"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const size = [10, 20, 50, 100].includes(requestedSize) ? requestedSize : 20;
  const acknowledgedFilter = searchParams.get("acknowledged");
  const severityParam = searchParams.get("severity") ?? "";
  const severityFilter = useMemo(() => severityParam.split(",").filter(Boolean), [severityParam]);
  const fromDate = searchParams.get("from");
  const toDate = searchParams.get("to");

  const { data: alertsData, isLoading, error, refetch } = useAlerts(
    projectId!,
    acknowledgedFilter === "true" ? true : acknowledgedFilter === "false" ? false : undefined,
    page,
    size,
    severityFilter,
    fromDate ?? undefined,
    toDate ?? undefined
  );

  const acknowledgeAlert = useAcknowledgeAlert(projectId ?? '');
  const [acknowledgeError, setAcknowledgeError] = useState<string | null>(null);
  const [bulkPending, setBulkPending] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [severityOpen, setSeverityOpen] = useState(false);
  const [localAcknowledgedFilter, setLocalAcknowledgedFilter] = useState<string | undefined>(acknowledgedFilter || undefined);
  const [localSeverityFilter, setLocalSeverityFilter] = useState<string[]>(severityFilter);
  const [localFromDate, setLocalFromDate] = useState<Date | null>(fromDate ? new Date(fromDate) : null);
  const [localToDate, setLocalToDate] = useState<Date | null>(toDate ? new Date(toDate) : null);

  const filteredAlerts = alertsData?.items ?? [];

  const handleApplyFilters = useCallback(() => {
    setSelectedIds(new Set());
    const params = new URLSearchParams();
    params.set("page", "1");
    if (size !== 20) params.set("size", String(size));
    if (localAcknowledgedFilter) params.set("acknowledged", localAcknowledgedFilter);
    if (localSeverityFilter.length > 0) params.set("severity", localSeverityFilter.join(","));
    if (localFromDate) params.set("from", dateKey(localFromDate));
    if (localToDate) params.set("to", dateKey(localToDate));
    setSearchParams(params, { replace: true });
    setFiltersOpen(false);
  }, [size, localAcknowledgedFilter, localSeverityFilter, localFromDate, localToDate, setSearchParams]);

  const handleClearFilters = useCallback(() => {
    setSelectedIds(new Set());
    setLocalAcknowledgedFilter(undefined);
    setLocalSeverityFilter([]);
    setLocalFromDate(null);
    setLocalToDate(null);
    setSearchParams({ page: "1" }, { replace: true });
    setFiltersOpen(false);
  }, [setSearchParams]);

  const handlePageChange = useCallback((newPage: number) => {
    setSelectedIds(new Set());
    const params = new URLSearchParams(searchParams);
    params.set("page", newPage.toString());
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleSizeChange = useCallback((newSize: number) => {
    setSelectedIds(new Set());
    const params = new URLSearchParams(searchParams);
    params.set("size", newSize.toString());
    params.set("page", "1");
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleRowClick = (alert: Alert) => {
    setSelectedAlert(alert);
  };

  const handleAcknowledge = async (id: string) => {
    if (acknowledgeAlert.isPending || bulkPending) return;
    setAcknowledgeError(null);
    try {
      await acknowledgeAlert.mutateAsync(id);
      setSelectedAlert(null);
      void refetch();
    } catch (err) {
      setAcknowledgeError("The alert could not be acknowledged. Its state has not changed.");
    }
  };

  const handleBulkAcknowledge = async () => {
    if (acknowledgeAlert.isPending || bulkPending) return;
    setAcknowledgeError(null);
    setBulkPending(true);
    const remaining = new Set(selectedIds);
    try {
      for (const id of selectedIds) {
        await acknowledgeAlert.mutateAsync(id);
        remaining.delete(id);
      }
    } catch (err) {
      setAcknowledgeError("Some alerts could not be acknowledged. Refresh the list before retrying.");
    } finally {
      setSelectedIds(remaining);
      setBulkPending(false);
      void refetch();
    }
  };

  const handleSelectionChange = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredAlerts.map((a) => a.id)));
    } else {
      setSelectedIds(new Set());
    }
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
        <p className="text-destructive">Failed to load alerts</p>
        <Button className="mt-3" onClick={() => void refetch()}>Retry</Button>
      </div>
    );
  }

  const total = alertsData?.total || 0;
  const totalPages = alertsData?.pages || 1;

  return (
    <div className="space-y-6">
      {acknowledgeError && <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{acknowledgeError}</p>}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Alerts</h1>
          <p className="text-muted-foreground">Monitor and manage quality gate alerts</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-end space-y-0 py-2">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFiltersOpen(!filtersOpen)}
              className={cn("gap-1", filtersOpen && "bg-accent")}
            >
              <Filter className="h-4 w-4" />
              Filters
              <ChevronDown className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        {filtersOpen && <CardContent>
            <div className="space-y-4 pb-4 animate-in">
              <div className="grid gap-4 md:grid-cols-4">
                <div>
                  <Label htmlFor="alert-acknowledged-filter" className="text-sm font-medium mb-1 block">Acknowledged</Label>
                  <Select
                    value={localAcknowledgedFilter || "all"}
                    onValueChange={setLocalAcknowledgedFilter}
                  >
                    <SelectTrigger id="alert-acknowledged-filter" className="w-full">
                      <SelectValue placeholder="All" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectSeparator />
                      <SelectItem value="true">Acknowledged</SelectItem>
                      <SelectItem value="false">Unacknowledged</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="alert-severity-filter" className="text-sm font-medium mb-1 block">Severity</Label>
                  <Popover open={severityOpen} onOpenChange={setSeverityOpen}>
                    <PopoverTrigger asChild>
                      <Button id="alert-severity-filter" type="button" variant="outline" className="w-full justify-between font-normal" aria-expanded={severityOpen}>
                        {localSeverityFilter.length ? `${localSeverityFilter.length} selected` : "All severities"}
                        <ChevronDown className="size-4" aria-hidden="true" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-56 p-2" sideOffset={5}>
                      <div className="space-y-1">
                        {SEVERITY_OPTIONS.map((opt) => (
                          <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                            <Checkbox
                              checked={localSeverityFilter.includes(opt.value)}
                              onCheckedChange={(checked) =>
                                setLocalSeverityFilter((prev) =>
                                  checked ? [...prev, opt.value] : prev.filter((v) => v !== opt.value)
                                )
                              }
                            />
                            <span className="text-sm">{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <Label className="text-sm font-medium mb-1 block">Date Range</Label>
                  <DateRangePicker
                    from={localFromDate}
                    to={localToDate}
                    onChange={(range) => {
                      setLocalFromDate(range.from);
                      setLocalToDate(range.to);
                    }}
                    placeholder="Select range"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button size="sm" onClick={handleApplyFilters} className="flex-1">
                    Apply
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleClearFilters} className="flex-1">
                    Clear
                  </Button>
                </div>
              </div>
            </div>
        </CardContent>}
      </Card>

      <Card>
        <CardContent className="p-0">
          {filteredAlerts.length > 0 ? (
            <>
              <div className="hidden overflow-x-auto xl:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={filteredAlerts.length > 0 && selectedIds.size === filteredAlerts.length}
                          onCheckedChange={handleSelectAll}
                          aria-label="Select all"
                        />
                      </TableHead>
                      <TableHead className="w-44">Signal</TableHead>
                      <TableHead>Record and evidence</TableHead>
                      <TableHead className="w-36">Review</TableHead>
                      <TableHead className="w-44">Observed</TableHead>
                      <TableHead className="w-32">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAlerts.map((alert) => (
                      <TableRow
                        key={alert.id}
                        onClick={() => handleRowClick(alert)}
                        className="cursor-pointer hover:bg-muted/50"
                        data-state={selectedIds.has(alert.id) ? "selected" : undefined}
                      >
                        <TableCell className="p-3">
                          <Checkbox
                            checked={selectedIds.has(alert.id)}
                            onCheckedChange={(checked) => handleSelectionChange(alert.id, checked as boolean)}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Select alert ${alert.id.slice(0, 8)}`}
                          />
                        </TableCell>
                        <TableCell className="py-3 align-middle">
                          <Badge variant={getSeverityBadgeVariant(alert.severity)} className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            {alert.severity}
                          </Badge>
                          <span className="mt-1 block text-xs text-muted-foreground">{alert.type.replace(/_/g, " ").toLowerCase()}</span>
                        </TableCell>
                        <TableCell className="max-w-0 py-3 align-middle">
                          <Link to={`/projects/${projectId}/alerts/${alert.id}`} className="block truncate font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={(event) => event.stopPropagation()}>{alert.message}</Link>
                          <span className="mt-1 block truncate font-mono text-[11px] text-muted-foreground">Policy {alert.gate_policy_id} · Report {alert.comparison_report_id}</span>
                        </TableCell>
                        <TableCell className="py-3 align-middle">
                          {alert.acknowledged ? (
                            <Badge variant="success" className="gap-1">
                              <Check className="h-3 w-3" />
                              Acknowledged
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <X className="h-3 w-3" />
                              Unacknowledged
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="py-3 text-xs text-muted-foreground">{formatDate(alert.created_at)}</TableCell>
                        <TableCell className="py-3">
                          {!alert.acknowledged && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAcknowledge(alert.id);
                              }}
                              disabled={acknowledgeAlert.isPending || bulkPending}
                              className="h-8 px-2"
                            >
                              Acknowledge
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={6} className="py-4">
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-muted-foreground">
                            Showing {filteredAlerts.length} on this page · {total} matching alerts
                          </div>
                          {totalPages > 1 && <div className="flex items-center gap-2">
                            <Select value={size.toString()} onValueChange={(v) => handleSizeChange(parseInt(v, 10))}>
                              <SelectTrigger id="alerts-per-page" aria-label={`${size} alerts per page`} className="w-[100px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="10">10</SelectItem>
                                <SelectItem value="20">20</SelectItem>
                                <SelectItem value="50">50</SelectItem>
                                <SelectItem value="100">100</SelectItem>
                              </SelectContent>
                            </Select>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                aria-label="Previous alerts page"
                                onClick={() => handlePageChange(page - 1)}
                                disabled={page <= 1}
                              >
                                <ChevronLeft className="h-4 w-4" />
                              </Button>
                              <span className="px-3 text-sm">{page} / {totalPages}</span>
                              <Button
                                variant="outline"
                                size="sm"
                                aria-label="Next alerts page"
                                onClick={() => handlePageChange(page + 1)}
                                disabled={page >= totalPages}
                              >
                                <ChevronLeft className="h-4 w-4 rotate-180" />
                              </Button>
                            </div>
                          </div>}
                        </div>
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
              <div className="space-y-3 p-4 xl:hidden">
                {filteredAlerts.map((alert) => (
                  <article key={alert.id} className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Checkbox
                        checked={selectedIds.has(alert.id)}
                        onCheckedChange={(checked) => handleSelectionChange(alert.id, checked as boolean)}
                        aria-label={`Select alert ${alert.id.slice(0, 8)}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap gap-2">
                          <Badge variant={getSeverityBadgeVariant(alert.severity)} className="gap-1"><AlertTriangle className="h-3 w-3" />{alert.severity}</Badge>
                          <Badge variant={getTypeBadgeVariant(alert.type)} className="capitalize">{alert.type.replace(/_/g, " ")}</Badge>
                        </div>
                        <Link className="mt-3 block font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" to={`/projects/${projectId}/alerts/${alert.id}`}>{alert.message}</Link>
                        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                          <div><dt className="text-xs text-muted-foreground">Gate policy</dt><dd className="truncate font-mono">{alert.gate_policy_id.slice(0, 8)}...</dd></div>
                          <div><dt className="text-xs text-muted-foreground">Comparison</dt><dd className="truncate font-mono">{alert.comparison_report_id.slice(0, 8)}...</dd></div>
                          <div><dt className="text-xs text-muted-foreground">Acknowledged</dt><dd>{alert.acknowledged ? "Yes" : "No"}</dd></div>
                          <div><dt className="text-xs text-muted-foreground">Created</dt><dd>{formatDate(alert.created_at)}</dd></div>
                        </dl>
                        {!alert.acknowledged && <Button size="sm" variant="outline" className="mt-4 w-full" disabled={acknowledgeAlert.isPending || bulkPending} onClick={() => handleAcknowledge(alert.id)}>Acknowledge</Button>}
                      </div>
                    </div>
                  </article>
                ))}
                <p className="px-2 text-sm text-muted-foreground">Showing {filteredAlerts.length} on this page · {total} matching alerts</p>
                {totalPages > 1 && <nav aria-label="Mobile alert pages" className="flex items-center justify-between gap-2 px-2 pb-2">
                  <Button variant="outline" size="sm" onClick={() => handlePageChange(page - 1)} disabled={page <= 1}><ChevronLeft className="size-4" aria-hidden="true" />Previous</Button>
                  <span className="text-sm tabular-nums">{page} / {totalPages}</span>
                  <Button variant="outline" size="sm" onClick={() => handlePageChange(page + 1)} disabled={page >= totalPages}>Next<ChevronLeft className="size-4 rotate-180" aria-hidden="true" /></Button>
                </nav>}
              </div>
              {selectedIds.size > 0 && (
                <CardFooter className="border-t bg-muted/30">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      {selectedIds.size} selected
                    </span>
                    <Button
                      size="sm"
                      onClick={handleBulkAcknowledge}
                      disabled={acknowledgeAlert.isPending || bulkPending}
                      loading={bulkPending}
                    >
                      Acknowledge Selected
                    </Button>
                  </div>
                </CardFooter>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
              <Bell className="mb-4 size-10 text-primary/60" strokeWidth={1.25} aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold text-muted-foreground">No alerts found</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {total === 0 && !acknowledgedFilter && !severityFilter.length && !fromDate && !toDate ? "No alerts have been generated for this project." : "No alerts match these filters."}
              </p>
              {total === 0 && <Link className="mt-5 inline-flex min-h-10 items-center border border-input bg-background px-4 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" to={`/projects/${projectId}/comparisons`}>Review comparisons</Link>}
            </div>
          )}
        </CardContent>
      </Card>

      <Drawer open={!!selectedAlert} onOpenChange={(open) => !open && setSelectedAlert(null)}>
        <DrawerContent className="w-96 max-w-[90vw] ml-auto">
          <DrawerHeader>
            <DrawerTitle>Alert Details</DrawerTitle>
            <DrawerDescription>
              {selectedAlert?.id.slice(0, 8)}...
            </DrawerDescription>
          </DrawerHeader>
          {selectedAlert && (
            <div className="space-y-6 pb-6">
              <div className="flex items-start gap-4">
                <Badge variant={getSeverityBadgeVariant(selectedAlert.severity)} className="gap-1 mt-0.5">
                  <AlertTriangle className="h-3 w-3" />
                  {selectedAlert.severity}
                </Badge>
                <Badge variant={getTypeBadgeVariant(selectedAlert.type)} className="capitalize mt-0.5">
                  {selectedAlert.type.replace(/_/g, " ")}
                </Badge>
              </div>

              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Message</Label>
                  <p className="mt-1 whitespace-pre-wrap">{selectedAlert.message}</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Gate Policy</Label>
                    <p className="mt-1 font-mono text-sm">{selectedAlert.gate_policy_id}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Comparison</Label>
                    <p className="mt-1 font-mono text-sm">{selectedAlert.comparison_report_id}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Created</Label>
                    <p className="mt-1 text-sm">{formatDate(selectedAlert.created_at)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                      <div className="mt-1">
                      {selectedAlert.acknowledged ? (
                        <Badge variant="success" className="gap-1">
                          <Check className="h-3 w-3" />
                          Acknowledged
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1">
                          <X className="h-3 w-3" />
                          Unacknowledged
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {selectedAlert.acknowledged && (
                  <div className="grid gap-4 md:grid-cols-2 border-t pt-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Acknowledged By</Label>
                      <p className="mt-1 text-sm">{selectedAlert.acknowledged_by || "Unknown"}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Acknowledged At</Label>
                      <p className="mt-1 text-sm">
                        {selectedAlert.acknowledged_at ? formatDate(selectedAlert.acknowledged_at) : "Unknown"}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <DrawerFooter>
                {!selectedAlert.acknowledged && (
                  <Button
                    onClick={() => handleAcknowledge(selectedAlert.id)}
                    disabled={acknowledgeAlert.isPending || bulkPending}
                    loading={acknowledgeAlert.isPending}
                    className="w-full"
                  >
                    Acknowledge Alert
                  </Button>
                )}
                {selectedAlert.acknowledged && (
                  <Button variant="outline" onClick={() => setSelectedAlert(null)} className="w-full">
                    Close
                  </Button>
                )}
              </DrawerFooter>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}

export function AlertPage() {
  const { projectId, alertId } = useParams<{ projectId: string; alertId: string }>();
  const navigate = useNavigate();
  const { data: alert, isLoading, error, refetch } = useAlert(projectId ?? "", alertId ?? "");
  const acknowledgeAlert = useAcknowledgeAlert(projectId ?? "");
  const [acknowledgeError, setAcknowledgeError] = useState<string | null>(null);
  const acknowledge = async () => {
    if (!alert || acknowledgeAlert.isPending) return;
    setAcknowledgeError(null);
    try {
      await acknowledgeAlert.mutateAsync(alert.id);
    } catch {
      setAcknowledgeError("The alert could not be acknowledged. Its state has not changed.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    const missing = (error as { status?: number }).status === 404;
    return <div className="mx-auto max-w-3xl space-y-4 py-10 text-center"><h1 className="text-2xl font-display font-semibold">{missing ? "Alert not found" : "Signal record unavailable"}</h1><p className="text-muted-foreground">{missing ? "This alert is not available in this project." : "The alert could not be loaded. Check your access or try again."}</p><div className="flex justify-center gap-2"><Button variant="outline" onClick={() => navigate(`/projects/${projectId}/alerts`)}>Back to alerts</Button>{!missing && <Button onClick={() => void refetch()}>Retry</Button>}</div></div>;
  }

  if (!alert) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Alert Not Found</h1>
            <p className="text-muted-foreground">The requested alert does not exist.</p>
          </div>
          <Button variant="outline" onClick={() => navigate(`/projects/${projectId}/alerts`)}>
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back to Alerts
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Alert Details</h1>
          <p className="text-muted-foreground">ID: {alert.id}</p>
        </div>
        <Button variant="outline" onClick={() => navigate(`/projects/${projectId}/alerts`)}>
          <ChevronLeft className="mr-2 h-4 w-4" />
          Back to Alerts
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <CardTitle>Alert {alert.id.slice(0, 8)}...</CardTitle>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <Badge variant={getSeverityBadgeVariant(alert.severity)} className="gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {alert.severity}
                </Badge>
                <Badge variant={getTypeBadgeVariant(alert.type)} className="capitalize">
                  {alert.type.replace(/_/g, " ")}
                </Badge>
              </div>
            </div>
            {alert.acknowledged ? (
              <Badge variant="success" className="gap-1 self-start">
                <Check className="h-3 w-3" />
                Acknowledged
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1 self-start">
                <X className="h-3 w-3" />
                Unacknowledged
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {acknowledgeError && <p role="alert" className="border border-destructive/40 p-3 text-sm text-destructive">{acknowledgeError}</p>}
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Message</Label>
            <p className="mt-2 whitespace-pre-wrap text-base">{alert.message}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Gate Policy</Label>
              <p className="mt-1 font-mono text-sm">
                <Button variant="ghost" size="sm" className="p-0 h-auto" onClick={() => navigate(`/projects/${projectId}/gates/${alert.gate_policy_id}`)}>
                  {alert.gate_policy_id}
                </Button>
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Comparison Report</Label>
              <p className="mt-1 font-mono text-sm">
                <Button variant="ghost" size="sm" className="p-0 h-auto" onClick={() => navigate(`/projects/${projectId}/comparisons/${alert.comparison_report_id}`)}>
                  {alert.comparison_report_id}
                </Button>
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Created</Label>
              <p className="mt-1 text-sm">{formatDate(alert.created_at)}</p>
            </div>
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Status</Label>
              <div className="mt-1">
                {alert.acknowledged ? (
                  <Badge variant="success" className="gap-1">
                    <Check className="h-3 w-3" />
                    Acknowledged
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1">
                    <X className="h-3 w-3" />
                    Unacknowledged
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {alert.acknowledged && (
            <div className="grid gap-4 md:grid-cols-2 border-t pt-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Acknowledged By</Label>
                <p className="mt-1 text-sm">{alert.acknowledged_by || "Unknown"}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Acknowledged At</Label>
                <p className="mt-1 text-sm">
                  {alert.acknowledged_at ? formatDate(alert.acknowledged_at) : "Unknown"}
                </p>
              </div>
            </div>
          )}

          {!alert.acknowledged && (
            <div className="pt-4 border-t">
              <Button
                onClick={() => void acknowledge()}
                disabled={acknowledgeAlert.isPending}
                loading={acknowledgeAlert.isPending}
                className="w-full"
              >
                Acknowledge Alert
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
