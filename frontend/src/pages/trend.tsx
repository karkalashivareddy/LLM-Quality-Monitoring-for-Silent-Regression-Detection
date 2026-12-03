"use client";

import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function TrendPage() {
  const { projectId: _projectId, trendId } = useParams<{ projectId: string; trendId: string }>();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Trend {trendId}</h1>
      <Card><CardHeader><CardTitle>Trend Details</CardTitle></CardHeader><CardContent>Coming soon...</CardContent></Card>
    </div>
  );
}