"use client";

import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function ModelPage() {
  const { projectId: _projectId, modelId } = useParams<{ projectId: string; modelId: string }>();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Model {modelId}</h1>
      <Card><CardHeader><CardTitle>Model Details</CardTitle></CardHeader><CardContent>Coming soon...</CardContent></Card>
    </div>
  );
}