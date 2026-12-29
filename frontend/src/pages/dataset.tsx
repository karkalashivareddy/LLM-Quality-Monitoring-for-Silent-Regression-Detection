"use client";

import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { useState, useMemo, useCallback } from "react";
import { Loader2, ChevronLeft, Plus, Search, FileText, Lock, Unlock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";

import { Pagination } from "@/components/ui/pagination";
import { FileUpload, FilePreview } from "@/components/ui/file-upload";
import { useDataset, useDatasets, useCreateDataset, useDatasetVersions, useCreateDatasetVersion, useDatasetItems, useLockDatasetVersion } from "@/api/hooks";
import { formatDate } from "@/lib/utils";
import { parseDatasetCsv } from "@/lib/parse-dataset-csv";
import { toast } from "@/hooks/use-toast";

interface DatasetItemForm {
  input: string;
  expected_output: string;
  rubric: string;
  tags: string;
}

export function DatasetPage() {
  const { projectId, datasetId } = useParams<{ projectId: string; datasetId?: string }>();
  const navigate = useNavigate();
  const _location = useLocation(); void _location;

  void datasetId;
  const isListView = !datasetId;

  // List view state
  const [listPage, setListPage] = useState(1);
  const [listSize, setListSize] = useState(20);
  const [searchQuery, setSearchQuery] = useState("");
  const [createDatasetOpen, setCreateDatasetOpen] = useState(false);
  const [newDatasetName, setNewDatasetName] = useState("");
  const [newDatasetDescription, setNewDatasetDescription] = useState("");
  const [createDatasetError, setCreateDatasetError] = useState("");

  // Detail view state
  const [activeTab, setActiveTab] = useState("overview");
  const [versionsPage, setVersionsPage] = useState(1);
  const [versionsSize, setVersionsSize] = useState(20);
  const [itemsPage, setItemsPage] = useState(1);
  const [itemsSize, setItemsSize] = useState(50);
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
  const [createVersionOpen, setCreateVersionOpen] = useState(false);
  const [createVersionDescription, setCreateVersionDescription] = useState("");
  const [createVersionItems, setCreateVersionItems] = useState<DatasetItemForm[]>([{ input: "", expected_output: "", rubric: "", tags: "" }]);
  const [_importOpen, _setImportOpen] = useState(false); void _importOpen; void _setImportOpen;
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importParsingError, setImportParsingError] = useState<string | null>(null);

  // API hooks
  const { data: datasetsData, isLoading: datasetsLoading, isError: datasetsError, refetch: refetchDatasets } = useDatasets(projectId!, listPage, listSize);
  const { data: datasetDetail, isLoading: datasetDetailLoading, isError: datasetDetailError, refetch: refetchDataset } = useDataset(projectId!, datasetId ?? "");
  const createDatasetMutation = useCreateDataset(projectId!);
  const { data: versionsData, isLoading: versionsLoading, refetch: refetchVersions } = useDatasetVersions(projectId!, datasetId!, versionsPage, versionsSize);
  const createVersionMutation = useCreateDatasetVersion(projectId!, datasetId!);
  const { data: itemsData, isLoading: itemsLoading } = useDatasetItems(projectId!, datasetId!, selectedVersion ?? 0, itemsPage, itemsSize);
  const lockVersionMutation = useLockDatasetVersion(projectId!, datasetId!);
  void lockVersionMutation;

  // Handle search by filtering client-side (or could be server-side)
  const filteredDatasets = useMemo(() => {
    if (!searchQuery) return datasetsData?.items || [];
    const query = searchQuery.toLowerCase();
    return (datasetsData?.items || []).filter(
      (d) => d.name.toLowerCase().includes(query) || d.description?.toLowerCase().includes(query)
    );
  }, [datasetsData, searchQuery]);

  // List view handlers
  const handleCreateDataset = async () => {
    if (createDatasetMutation.isPending) return;
    if (!newDatasetName.trim()) { setCreateDatasetError("Enter a dataset name."); return; }
    setCreateDatasetError("");
    try {
      await createDatasetMutation.mutateAsync({ name: newDatasetName.trim(), description: newDatasetDescription.trim() });
      toast({ title: "Success", description: "Dataset created successfully" });
      setCreateDatasetOpen(false);
      setNewDatasetName("");
      setNewDatasetDescription("");
      setCreateDatasetError("");
      void refetchDatasets();
    } catch (error: any) {
      setCreateDatasetError("Dataset could not be created. Check the fields or connection and try again.");
    }
  };

  const handleDatasetClick = (id: string) => {
    navigate(`/projects/${projectId}/datasets/${id}`);
  };

  // Detail view handlers
  const handleCreateVersion = async () => {
    if (!createVersionDescription.trim()) {
      toast({ title: "Error", description: "Version description is required", variant: "destructive" });
      return;
    }
    const invalidItem = createVersionItems.some(item => !item.input.trim() && (item.expected_output.trim() || item.rubric.trim() || item.tags.trim()));
    if (invalidItem) { toast({ title: "Input required", description: "Each filled item needs an input.", variant: "destructive" }); return; }
    const validItems = createVersionItems.filter(item => item.input.trim());
    if (validItems.length === 0) {
      toast({ title: "Error", description: "At least one item with input is required", variant: "destructive" });
      return;
    }
    try {
      await createVersionMutation.mutateAsync({
        description: createVersionDescription,
        items: validItems.map(item => ({
          input: item.input,
          expected_output: item.expected_output,
          rubric: item.rubric,
          tags: item.tags.split(",").map(t => t.trim()).filter(Boolean),
        })),
      });
      toast({ title: "Success", description: "Dataset version created successfully" });
      setCreateVersionOpen(false);
      setCreateVersionDescription("");
      setCreateVersionItems([{ input: "", expected_output: "", rubric: "", tags: "" }]);
      refetchVersions();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to create version", variant: "destructive" });
    }
  };

  const handleVersionClick = (version: number) => {
    setSelectedVersion(version);
    setItemsPage(1);
    setActiveTab("items");
  };

  const handleLockVersion = async (version: number) => {
    try {
      await lockVersionMutation.mutateAsync(version);
      toast({ title: "Success", description: "Version lock toggled" });
      refetchVersions();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to lock version", variant: "destructive" });
    }
  };

  const handleImportParse = useCallback((content: string) => {
    setImportParsingError(null);
    try {
      let parsed: any[];
      if (importFiles[0]?.name.endsWith(".json")) {
        parsed = JSON.parse(content);
        if (!Array.isArray(parsed)) {
          throw new Error("JSON must be an array of items");
        }
      } else {
        parsed = parseDatasetCsv(content);
      }

      // Validate required fields
      const validItems = parsed.map((item, idx) => {
        if (!item.input) {
          throw new Error(`Row ${idx + 1}: 'input' field is required`);
        }
        return {
          input: item.input,
          expected_output: item.expected_output || "",
          rubric: item.rubric || "",
          tags: Array.isArray(item.tags) ? item.tags.filter((tag: unknown) => typeof tag === "string") : typeof item.tags === "string" ? item.tags.split(";").map((tag: string) => tag.trim()).filter(Boolean) : [],
        };
      });
      setImportPreview(validItems);
    } catch (error: any) {
      setImportParsingError(error.message);
      setImportPreview([]);
    }
  }, [importFiles]);

  const handleImportConfirm = async () => {
    if (createVersionMutation.isPending) return;
    if (importPreview.length === 0) {
      toast({ title: "Error", description: "No valid items to import", variant: "destructive" });
      return;
    }
    try {
      await createVersionMutation.mutateAsync({
        description: `Imported from ${importFiles[0]?.name} on ${new Date().toLocaleDateString()}`,
        items: importPreview,
      });
      toast({ title: "Import confirmed", description: "Dataset version created from the selected file." });
      _setImportOpen(false);
      setImportFiles([]);
      setImportPreview([]);
      refetchVersions();
      setActiveTab("versions");
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to import", variant: "destructive" });
    }
  };

  const addVersionItem = () => {
    setCreateVersionItems([...createVersionItems, { input: "", expected_output: "", rubric: "", tags: "" }]);
  };

  const removeVersionItem = (index: number) => {
    if (createVersionItems.length <= 1) return;
    setCreateVersionItems(createVersionItems.filter((_, i) => i !== index));
  };

  const updateVersionItem = (index: number, field: keyof DatasetItemForm, value: string) => {
    setCreateVersionItems(
      createVersionItems.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  // Render list view
  if (isListView) {
    if (datasetsLoading) {
      return (
        <div className="flex items-center justify-center h-64" role="status" aria-label="Loading datasets">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
    }

    return (
      <div className="atlas-dataset-page space-y-5">
        <div className="atlas-route-masthead atlas-route-masthead--dataset" onPointerMove={(event) => { const bounds = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--atlas-archive-light", `${((event.clientX - bounds.left) / bounds.width) * 100}%`); }}>
          <span className="atlas-dataset-masthead__art" aria-hidden="true" />
          <div>
            <h1 className="text-3xl font-display font-bold">Datasets</h1>
            <p className="text-muted-foreground">Versioned cases for paired model evaluation.</p>
          </div>
          <Dialog open={createDatasetOpen} onOpenChange={setCreateDatasetOpen}>
            {(datasetsData?.total ?? 0) > 0 && <DialogTrigger asChild><Button><Plus className="size-4" />Create Dataset</Button></DialogTrigger>}
            <DialogContent className="atlas-dataset-create w-[min(calc(100vw-28px),520px)]" onEscapeKeyDown={(event) => { if (createDatasetMutation.isPending) event.preventDefault(); }}>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">Create Dataset</DialogTitle>
                <DialogDescription>Give this specimen archive a name. Add versioned cases after creating it.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <Input
                  label="Name"
                  placeholder="Enter dataset name"
                  value={newDatasetName}
                  onChange={(e) => { setNewDatasetName(e.target.value); setCreateDatasetError(""); }}
                  maxLength={200}
                  autoFocus
                  required
                />
                <Textarea
                  label="Description"
                  placeholder="Enter dataset description (optional)"
                  value={newDatasetDescription}
                  onChange={(e) => setNewDatasetDescription(e.target.value)}
                  maxLength={2000}
                  rows={3}
                />
              </div>
              {createDatasetError && <p className="atlas-dataset-create__error" role="alert">{createDatasetError}</p>}
              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateDatasetOpen(false)} disabled={createDatasetMutation.isPending}>Cancel</Button>
                <Button onClick={handleCreateDataset} disabled={createDatasetMutation.isPending}>
                  {createDatasetMutation.isPending ? "Creating..." : "Create Dataset"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {datasetsError ? <section className="atlas-dataset-state" role="alert"><div><h2 className="font-display text-2xl">Datasets could not be loaded</h2><p>Check project access or your connection, then retry.</p></div><Button variant="outline" onClick={() => void refetchDatasets()}>Retry datasets</Button></section> : <Card className="atlas-dataset-collection">
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Datasets ({datasetsData?.total || 0})</CardTitle>
              {(datasetsData?.total ?? 0) > 0 && <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  aria-label="Search datasets on this page"
                  placeholder="Search this page..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {filteredDatasets.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-7 text-center">
                <img src="/art/dataset-specimens.svg" alt="" className="atlas-dataset-empty__art" />
                <h3 className="font-display text-2xl font-semibold">{searchQuery ? "No matching datasets" : "Prepare your first dataset"}</h3>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">{searchQuery ? "Try a different search term." : "Create a dataset, then add and version cases for paired evaluation."}</p>
                {!searchQuery && <Button className="mt-4" onClick={() => setCreateDatasetOpen(true)}><Plus className="size-4" aria-hidden="true" />Create dataset</Button>}
              </div>
            ) : (
              <>
                <div className="hidden lg:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Versions</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDatasets.map((dataset) => (
                      <TableRow
                        key={dataset.id}
                        className="hover:bg-muted/50"
                      >
                        <TableCell className="font-medium"><Link className="atlas-dataset-record__link" to={`/projects/${projectId}/datasets/${dataset.id}`}>{dataset.name}</Link></TableCell>
                        <TableCell className="text-muted-foreground max-w-md truncate">
                          {dataset.description || "—"}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {dataset.version_count || 0}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatDate(dataset.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
                <div className="space-y-3 p-4 lg:hidden">
                  {filteredDatasets.map((dataset) => (
                    <button
                      key={dataset.id}
                      type="button"
                      onClick={() => handleDatasetClick(dataset.id)}
                      className="w-full rounded-xl border border-border bg-card p-4 text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Open dataset ${dataset.name}`}
                    >
                      <span className="block font-semibold">{dataset.name}</span>
                      <span className="mt-1 block text-sm text-muted-foreground">{dataset.description || "—"}</span>
                      <span className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <span><span className="block text-xs text-muted-foreground">Versions</span>{dataset.version_count || 0}</span>
                        <span><span className="block text-xs text-muted-foreground">Created</span>{formatDate(dataset.created_at)}</span>
                      </span>
                    </button>
                  ))}
                </div>
                {(datasetsData?.pages || 1) > 1 && <div>
                  <Pagination
                    page={listPage}
                    pages={datasetsData?.pages || 1}
                    total={datasetsData?.total || 0}
                    size={listSize}
                    onPageChange={setListPage}
                    onSizeChange={setListSize}
                    showSizeSelector
                  />
                </div>}
              </>
            )}
          </CardContent>
        </Card>}
      </div>
    );
  }

  // Detail view - need to fetch dataset info
  if (datasetDetailLoading) {
    return <div className="flex min-h-64 items-center justify-center" role="status"><Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" /><span className="sr-only">Loading dataset</span></div>;
  }

  if (datasetDetailError || !datasetDetail) {
    return (
      <Card role={datasetDetailError ? "alert" : "status"} className="mx-auto mt-8 max-w-xl rounded-none">
        <CardHeader><h1 className="font-display text-3xl font-bold">{datasetDetailError ? "Dataset unavailable" : "Dataset not found"}</h1><p className="text-sm text-muted-foreground">{datasetDetailError ? "The dataset could not be loaded. Check project access or retry." : "This dataset is not available in the current project."}</p></CardHeader>
        <CardFooter className="gap-2"><Button variant="outline" onClick={() => navigate(`/projects/${projectId}/datasets`)}>Back to datasets</Button>{datasetDetailError && <Button variant="ghost" onClick={() => void refetchDataset()}>Retry</Button>}</CardFooter>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="break-words font-display text-3xl font-bold">{datasetDetail.name}</h1>
          <p className="text-muted-foreground">{datasetDetail.description || "Manage dataset versions and items"}</p>
        </div>
        <Button variant="outline" onClick={() => navigate(`/projects/${projectId}/datasets`)}>
          <ChevronLeft className="mr-2 h-4 w-4" />Back to Datasets
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="versions">Versions ({versionsData?.total || 0})</TabsTrigger>
          <TabsTrigger value="items">Items {selectedVersion ? `(v${selectedVersion})` : ""}</TabsTrigger>
          <TabsTrigger value="import">Import</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Versions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{versionsData?.total || 0}</div>
                <p className="text-xs text-muted-foreground">Dataset versions</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {versionsData?.items.reduce((sum, v) => sum + v.item_count, 0) ?? "Unavailable"}
                </div>
                <p className="text-xs text-muted-foreground">In displayed versions</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Latest Version</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {versionsData?.items[0]?.version || "—"}
                </div>
                <p className="text-xs text-muted-foreground">Most recent</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Created</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm font-bold">
                  {datasetDetail.created_at
                    ? formatDate(datasetDetail.created_at)
                    : "—"}
                </div>
                <p className="text-xs text-muted-foreground">Dataset creation date</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Versions Tab */}
        <TabsContent value="versions">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Dataset Versions</h2>
            <Dialog open={createVersionOpen} onOpenChange={setCreateVersionOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="mr-2 h-4 w-4" />Create Version</Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Dataset Version</DialogTitle>
                  <DialogDescription>Add a new version with evaluation items</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
                  <Textarea
                    label="Version Description"
                    placeholder="Describe this version..."
                    value={createVersionDescription}
                    onChange={(e) => setCreateVersionDescription(e.target.value)}
                    rows={3}
                  />
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Items</h4>
                      <Button variant="outline" size="sm" onClick={addVersionItem}>
                        <Plus className="mr-1 h-4 w-4" />Add Item
                      </Button>
                    </div>
                    {createVersionItems.map((item, index) => (
                      <Card key={index} className="p-4">
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <span className="font-medium">Item {index + 1}</span>
                          <Button variant="ghost" size="icon" onClick={() => removeVersionItem(index)} disabled={createVersionItems.length <= 1}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="grid gap-4">
                          <Textarea
                            label="Input *"
                            placeholder="Enter the input/prompt..."
                            value={item.input}
                            onChange={(e) => updateVersionItem(index, "input", e.target.value)}
                            rows={2}
                          />
                          <Textarea
                            label="Expected Output"
                            placeholder="Enter the expected output..."
                            value={item.expected_output}
                            onChange={(e) => updateVersionItem(index, "expected_output", e.target.value)}
                            rows={2}
                          />
                          <Textarea
                            label="Rubric"
                            placeholder="Enter evaluation rubric..."
                            value={item.rubric}
                            onChange={(e) => updateVersionItem(index, "rubric", e.target.value)}
                            rows={2}
                          />
                          <Input
                            label="Tags (comma-separated)"
                            placeholder="tag1, tag2, tag3"
                            value={item.tags}
                            onChange={(e) => updateVersionItem(index, "tags", e.target.value)}
                          />
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setCreateVersionOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreateVersion} disabled={createVersionMutation.isPending}>
                    {createVersionMutation.isPending ? "Creating..." : "Create Version"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {versionsLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : versionsData?.items.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium">No versions yet</h3>
                <p className="text-muted-foreground">Create your first dataset version</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Version</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Items</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {versionsData?.items.map((version) => (
                    <TableRow key={version.id} data-selected={selectedVersion === version.version}>
                      <TableCell className="font-medium font-mono"><button type="button" className="atlas-dataset-version__select" aria-pressed={selectedVersion === version.version} onClick={() => handleVersionClick(version.version)}>v{version.version}</button></TableCell>
                      <TableCell className="text-muted-foreground max-w-md truncate">
                        {version.description || "—"}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{version.item_count}</TableCell>
                      <TableCell>
                        <Badge variant={(version as any).locked ? "success" : "outline"}>
                          {(version as any).locked ? <Lock className="mr-1 h-3 w-3" /> : <Unlock className="mr-1 h-3 w-3" />}
                          {(version as any).locked ? "Locked" : "Editable"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(version.created_at)}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" aria-label={(version as any).locked ? `Unlock version ${version.version}` : `Lock version ${version.version}`} onClick={(e) => { e.stopPropagation(); handleLockVersion(version.version); }} disabled={lockVersionMutation.isPending}>
                          {(version as any).locked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
              <div className="space-y-3 lg:hidden">
                {versionsData?.items.map((version) => (
                  <article key={version.id} className="rounded-xl border border-border bg-card p-4">
                    <button type="button" className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => handleVersionClick(version.version)}>
                      <span className="flex items-center justify-between gap-3"><span className="font-mono font-semibold">Version {version.version}</span><Badge variant={(version as any).locked ? "success" : "outline"}>{(version as any).locked ? "Locked" : "Editable"}</Badge></span>
                      <span className="mt-2 block text-sm text-muted-foreground">{version.description || "No description"}</span>
                      <span className="mt-3 grid grid-cols-2 gap-3 text-sm"><span><span className="block text-xs text-muted-foreground">Items</span>{version.item_count}</span><span><span className="block text-xs text-muted-foreground">Created</span>{formatDate(version.created_at)}</span></span>
                    </button>
                    <Button className="mt-3" variant="outline" size="sm" onClick={() => handleLockVersion(version.version)} disabled={lockVersionMutation.isPending}>
                      {(version as any).locked ? <Unlock className="mr-2 h-4 w-4" /> : <Lock className="mr-2 h-4 w-4" />}{(version as any).locked ? "Unlock version" : "Lock version"}
                    </Button>
                  </article>
                ))}
              </div>
              <div>
                <Pagination
                  page={versionsPage}
                  pages={versionsData?.pages || 1}
                  total={versionsData?.total || 0}
                  size={versionsSize}
                  onPageChange={setVersionsPage}
                  onSizeChange={setVersionsSize}
                  showSizeSelector
                />
              </div>
            </>
          )}
        </TabsContent>

        {/* Items Tab */}
        <TabsContent value="items">
          {selectedVersion === null ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium">Select a version</h3>
                <p className="text-muted-foreground">Click on a version in the Versions tab to view its items</p>
              </CardContent>
            </Card>
          ) : itemsLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : itemsData?.items.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium">No items in this version</h3>
                <p className="text-muted-foreground">Create a new version with items to get started</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Items (Version {selectedVersion})</h2>
                <Badge variant="outline">{itemsData?.total || 0} items</Badge>
              </div>
              <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Input</TableHead>
                    <TableHead>Expected Output</TableHead>
                    <TableHead>Rubric</TableHead>
                    <TableHead>Tags</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itemsData?.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="max-w-xs truncate font-mono text-sm">{item.input}</TableCell>
                      <TableCell className="max-w-xs truncate text-muted-foreground">{item.expected_output || "—"}</TableCell>
                      <TableCell className="max-w-xs truncate text-muted-foreground">{item.rubric || "—"}</TableCell>
                      <TableCell>
                        {item.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {item.tags.map((tag) => (
                              <Badge key={tag} variant="secondary" size="sm">{tag}</Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(item.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
              <div className="space-y-3 lg:hidden">
                {itemsData?.items.map((item) => (
                  <Card key={item.id} className="p-4">
                    <dl className="space-y-3 text-sm">
                      <div><dt className="text-xs text-muted-foreground">Input</dt><dd className="mt-1 break-words font-mono">{item.input}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Expected output</dt><dd className="mt-1 break-words">{item.expected_output || "—"}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Rubric</dt><dd className="mt-1 break-words">{item.rubric || "—"}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Tags</dt><dd className="mt-1 flex flex-wrap gap-1">{item.tags.length ? item.tags.map((tag) => <Badge key={tag} variant="secondary" size="sm">{tag}</Badge>) : "—"}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">Created</dt><dd className="mt-1">{formatDate(item.created_at)}</dd></div>
                    </dl>
                  </Card>
                ))}
              </div>
              <div>
                <Pagination
                  page={itemsPage}
                  pages={itemsData?.pages || 1}
                  total={itemsData?.total || 0}
                  size={itemsSize}
                  onPageChange={setItemsPage}
                  onSizeChange={setItemsSize}
                  showSizeSelector
                />
              </div>
            </>
          )}
        </TabsContent>

        {/* Import Tab */}
        <TabsContent value="import">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Import Dataset Version</CardTitle>
                <CardDescription>Upload a CSV or JSON file to create a new dataset version</CardDescription>
              </CardHeader>
              <CardContent>
                <FileUpload
                  accept=".csv,.json"
                  maxSize={10 * 1024 * 1024}
                  multiple={false}
                  onFilesChange={(files) => { setImportFiles(files); setImportPreview([]); setImportParsingError(null); }}
                  disabled={createVersionMutation.isPending}
                  value={importFiles}
                  label="Select CSV or JSON file"
                  helperText="CSV must have columns: input, expected_output, rubric, tags (semicolon-separated). JSON must be an array of objects with the same fields."
                />
              </CardContent>
            </Card>

            {importFiles.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  <FilePreview file={importFiles[0]} onParse={handleImportParse} />
                  {importParsingError && (
                    <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                      {importParsingError}
                    </div>
                  )}
                  {importPreview.length > 0 && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">Parsed Items ({importPreview.length})</h4>
                        <Badge variant="outline">{importPreview.length} items ready</Badge>
                      </div>
                      <div className="max-h-64 overflow-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Input</TableHead>
                              <TableHead>Expected Output</TableHead>
                              <TableHead>Rubric</TableHead>
                              <TableHead>Tags</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {importPreview.slice(0, 20).map((item, index) => (
                              <TableRow key={index}>
                                <TableCell className="max-w-xs truncate font-mono text-sm">{item.input}</TableCell>
                                <TableCell className="max-w-xs truncate text-muted-foreground">{item.expected_output || "—"}</TableCell>
                                <TableCell className="max-w-xs truncate text-muted-foreground">{item.rubric || "—"}</TableCell>
                                <TableCell>
                                  {item.tags.length > 0 ? (
                                    <div className="flex flex-wrap gap-1">
                                      {item.tags.map((tag: string) => (
                                        <Badge key={tag} variant="secondary" size="sm">{tag}</Badge>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                        {importPreview.length > 20 && (
                          <p className="text-sm text-muted-foreground mt-2 text-center">
                            Showing 20 of {importPreview.length} items
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => { setImportFiles([]); setImportPreview([]); setImportParsingError(null); }} disabled={createVersionMutation.isPending}>Clear</Button>
                  <Button onClick={handleImportConfirm} disabled={importPreview.length === 0 || createVersionMutation.isPending}>
                    {createVersionMutation.isPending ? "Importing..." : `Import ${importPreview.length} Items as New Version`}
                  </Button>
                </CardFooter>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
