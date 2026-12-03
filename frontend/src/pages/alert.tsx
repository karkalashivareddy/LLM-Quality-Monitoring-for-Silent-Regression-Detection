"use client";

import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function AlertPage() {
  const { projectId: _projectId, alertId } = useParams<{ projectId: string; alertId: string }>();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Alert {alertId}</h1>
      <Card><CardHeader><CardTitle>Alert Details</CardTitle></CardHeader><CardContent>Coming soon...</CardContent></Card>
    </div>
  );
}