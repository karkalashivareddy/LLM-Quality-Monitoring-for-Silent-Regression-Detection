"use client";

import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function RunPage() {
  const { projectId: _projectId, runId } = useParams<{ projectId: string; runId: string }>();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Run {runId}</h1>
      <Card><CardHeader><CardTitle>Run Details</CardTitle></CardHeader><CardContent>Coming soon...</CardContent></Card>
    </div>
  );
}