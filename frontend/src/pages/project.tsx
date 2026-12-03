"use client";

import { useProject, useDatasets, usePrompts, useModels, useRuns } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader2, ChevronLeft } from "lucide-react";
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

export function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { data: project, isLoading: projectLoading } = useProject(projectId!);
  const { data: datasets } = useDatasets(projectId!);
  const { data: prompts } = usePrompts(projectId!);
  const { data: models } = useModels(projectId!);
  const { data: runs } = useRuns(projectId!);

  const [activeTab, setActiveTab] = useState("overview");

  if (projectLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!project) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">{project.name}</h1>
          <p className="text-muted-foreground">{project.description || "No description"}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate(-1)}><ChevronLeft className="mr-2 h-4 w-4" />Back</Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="datasets">Datasets</TabsTrigger>
          <TabsTrigger value="prompts">Prompts</TabsTrigger>
          <TabsTrigger value="models">Models</TabsTrigger>
          <TabsTrigger value="runs">Runs</TabsTrigger>
          <TabsTrigger value="comparisons">Comparisons</TabsTrigger>
          <TabsTrigger value="gates">Gates</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Datasets</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{datasets?.total || 0}</div><p className="text-xs text-muted-foreground">Total datasets</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Prompts</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{prompts?.total || 0}</div><p className="text-xs text-muted-foreground">Prompt versions</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Models</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{models?.total || 0}</div><p className="text-xs text-muted-foreground">Model configs</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Runs</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{runs?.total || 0}</div><p className="text-xs text-muted-foreground">Evaluation runs</p></CardContent></Card>
          </div>
        </TabsContent>

        <TabsContent value="datasets">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Datasets</h2>
          </div>
        </TabsContent>

        <TabsContent value="prompts">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Prompts</h2>
          </div>
        </TabsContent>

        <TabsContent value="models">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Models</h2>
          </div>
        </TabsContent>

        <TabsContent value="runs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Evaluation Runs</h2>
          </div>
        </TabsContent>

        <TabsContent value="comparisons">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Comparisons</h2>
          </div>
        </TabsContent>

        <TabsContent value="gates">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Gate Policies</h2>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}