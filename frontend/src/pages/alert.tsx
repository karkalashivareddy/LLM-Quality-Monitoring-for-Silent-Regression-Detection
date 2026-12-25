"use client";

import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useState, useMemo, useCallback } from "react";
import { Loader2, ChevronLeft, AlertTriangle, Bell, Check, X, Filter, ChevronDown } from "lucide-react";
import { useAlerts, useAcknowledgeAlert } from "@/api/hooks";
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

export function AlertsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = parseInt(searchParams.get("page") || "1", 10);
  const size = parseInt(searchParams.get("size") || "20", 10);
  const acknowledgedFilter = searchParams.get("acknowledged");
  const severityFilter = searchParams.get("severity")?.split(",").filter(Boolean) || [];
  const fromDate = searchParams.get("from");
  const toDate = searchParams.get("to");

  const { data: alertsData, isLoading, error, refetch } = useAlerts(
    projectId!,
    acknowledgedFilter === "true" ? true : acknowledgedFilter === "false" ? false : undefined,
    page,
    size
  );

  const acknowledgeAlert = useAcknowledgeAlert(projectId ?? '');
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [localAcknowledgedFilter, setLocalAcknowledgedFilter] = useState<string | undefined>(acknowledgedFilter || undefined);
  const [localSeverityFilter, setLocalSeverityFilter] = useState<string[]>(severityFilter);
  void localSeverityFilter; void setLocalSeverityFilter;
  const [localFromDate, setLocalFromDate] = useState<Date | null>(fromDate ? new Date(fromDate) : null);
  const [localToDate, setLocalToDate] = useState<Date | null>(toDate ? new Date(toDate) : null);

  const filteredAlerts = useMemo(() => {
    if (!alertsData?.items) return [];
    return alertsData.items.filter((alert) => {
      if (localSeverityFilter.length > 0 && !localSeverityFilter.includes(alert.severity)) {
        return false;
      }
      if (localFromDate && new Date(alert.created_at) < localFromDate) {
        return false;
      }
      if (localToDate && new Date(alert.created_at) > localToDate) {
        return false;
      }
      return true;
    });
  }, [alertsData, localSeverityFilter, localFromDate, localToDate]);

  const handleApplyFilters = useCallback(() => {
    const params = new URLSearchParams();
    if (page !== 1) params.set("page", "1");
    if (localAcknowledgedFilter) params.set("acknowledged", localAcknowledgedFilter);
    if (localSeverityFilter.length > 0) params.set("severity", localSeverityFilter.join(","));
    if (localFromDate) params.set("from", localFromDate.toISOString().split("T")[0]);
    if (localToDate) params.set("to", localToDate.toISOString().split("T")[0]);
    setSearchParams(params, { replace: true });
    setFiltersOpen(false);
  }, [page, localAcknowledgedFilter, localSeverityFilter, localFromDate, localToDate, setSearchParams]);

  const handleClearFilters = useCallback(() => {
    setLocalAcknowledgedFilter(undefined);
    setLocalSeverityFilter([]);
    setLocalFromDate(null);
    setLocalToDate(null);
    setSearchParams({ page: "1" }, { replace: true });
    setFiltersOpen(false);
  }, [setSearchParams]);

  const handlePageChange = useCallback((newPage: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", newPage.toString());
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleSizeChange = useCallback((newSize: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("size", newSize.toString());
    params.set("page", "1");
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleRowClick = (alert: Alert) => {
    setSelectedAlert(alert);
  };

  const handleAcknowledge = async (id: string) => {
    try {
      await acknowledgeAlert.mutateAsync(id);
      refetch();
    } catch (err) {
      console.error("Failed to acknowledge alert:", err);
    }
  };

  const handleBulkAcknowledge = async () => {
    try {
      for (const id of selectedIds) {
        await acknowledgeAlert.mutateAsync(id);
      }
      setSelectedIds(new Set());
      refetch();
    } catch (err) {
      console.error("Failed to acknowledge alerts:", err);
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
      </div>
    );
  }

  const total = alertsData?.total || 0;
  const totalPages = alertsData?.pages || 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Alerts</h1>
          <p className="text-muted-foreground">Monitor and manage quality gate alerts</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Filters</CardTitle>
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
        <CardContent>
          {filtersOpen && (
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
                  <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
                    <PopoverTrigger asChild>
                      <Select
                        value={localSeverityFilter.join(",") || "all"}
                        onValueChange={(v) => setLocalSeverityFilter(v === "all" ? [] : v.split(","))}
                      >
                        <SelectTrigger id="alert-severity-filter" className="w-full">
                          <SelectValue placeholder="All severities" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All</SelectItem>
                          <SelectSeparator />
                          {SEVERITY_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
          )}
        </CardContent>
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
                      <TableHead>Severity</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Gate Policy</TableHead>
                      <TableHead>Comparison</TableHead>
                      <TableHead>Acknowledged</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="w-24">Actions</TableHead>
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
                        <TableCell>
                          <Badge variant={getSeverityBadgeVariant(alert.severity)} className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            {alert.severity}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getTypeBadgeVariant(alert.type)} className="capitalize">
                            {alert.type.replace(/_/g, " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[300px] truncate">{alert.message}</TableCell>
                        <TableCell className="font-mono text-xs">{alert.gate_policy_id.slice(0, 8)}...</TableCell>
                        <TableCell className="font-mono text-xs">{alert.comparison_report_id.slice(0, 8)}...</TableCell>
                        <TableCell>
                          {alert.acknowledged ? (
                            <Badge variant="success" className="gap-1">
                              <Check className="h-3 w-3" />
                              Yes
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <X className="h-3 w-3" />
                              No
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(alert.created_at)}</TableCell>
                        <TableCell>
                          {!alert.acknowledged && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAcknowledge(alert.id);
                              }}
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
                      <TableCell colSpan={9} className="py-4">
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-muted-foreground">
                            Showing {filteredAlerts.length} of {total} alerts
                          </div>
                          <div className="flex items-center gap-2">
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
                          </div>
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
                        <p className="mt-3 font-medium">{alert.message}</p>
                        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                          <div><dt className="text-xs text-muted-foreground">Gate policy</dt><dd className="truncate font-mono">{alert.gate_policy_id.slice(0, 8)}...</dd></div>
                          <div><dt className="text-xs text-muted-foreground">Comparison</dt><dd className="truncate font-mono">{alert.comparison_report_id.slice(0, 8)}...</dd></div>
                          <div><dt className="text-xs text-muted-foreground">Acknowledged</dt><dd>{alert.acknowledged ? "Yes" : "No"}</dd></div>
                          <div><dt className="text-xs text-muted-foreground">Created</dt><dd>{formatDate(alert.created_at)}</dd></div>
                        </dl>
                        {!alert.acknowledged && <Button size="sm" variant="outline" className="mt-4 w-full" onClick={() => handleAcknowledge(alert.id)}>Acknowledge</Button>}
                      </div>
                    </div>
                  </article>
                ))}
                <p className="px-2 text-sm text-muted-foreground">Showing {filteredAlerts.length} of {total} alerts</p>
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
                      disabled={acknowledgeAlert.isPending}
                      loading={acknowledgeAlert.isPending}
                    >
                      Acknowledge Selected
                    </Button>
                  </div>
                </CardFooter>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Bell className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground">No alerts found</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {total === 0 ? "No alerts have been generated for this project." : "No alerts match the current filters."}
              </p>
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
                    disabled={acknowledgeAlert.isPending}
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
  const { data: alertsData, isLoading } = useAlerts(projectId!, undefined, 1, 100);
  const alert = alertsData?.items.find((a) => a.id === alertId);
  const acknowledgeAlert = useAcknowledgeAlert(projectId ?? "");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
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
                onClick={() => acknowledgeAlert.mutate(alert.id)}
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
