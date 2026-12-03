"use client";

import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function DatasetPage() {
  const { projectId: _projectId, datasetId } = useParams<{ projectId: string; datasetId: string }>();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Dataset {datasetId}</h1>
      <Card><CardHeader><CardTitle>Dataset Details</CardTitle></CardHeader><CardContent>Coming soon...</CardContent></Card>
    </div>
  );
}