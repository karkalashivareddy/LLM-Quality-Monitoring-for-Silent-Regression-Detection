"use client";

import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function ComparisonPage() {
  const { projectId: _projectId, comparisonId } = useParams<{ projectId: string; comparisonId: string }>();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Comparison {comparisonId}</h1>
      <Card><CardHeader><CardTitle>Comparison Details</CardTitle></CardHeader><CardContent>Coming soon...</CardContent></Card>
    </div>
  );
}