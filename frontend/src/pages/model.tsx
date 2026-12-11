"use client";

import { useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useModel } from "@/api/hooks";
import { ModelDetail } from "@/components/model-detail";

export function ModelPage() {
  const { projectId, modelId } = useParams<{ projectId: string; modelId: string }>();
  const { data: model, isLoading, error } = useModel(projectId!, modelId!);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !model) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Model Not Found</h1>
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
          </CardHeader>
          <CardContent className="text-destructive">
            Failed to load model configuration.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ModelDetail model={model} projectId={projectId!} />
    </div>
  );
}