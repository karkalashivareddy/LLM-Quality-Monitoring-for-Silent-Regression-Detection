"use client";

import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function GatePage() {
  const { projectId: _projectId, gateId } = useParams<{ projectId: string; gateId: string }>();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Gate Policy {gateId}</h1>
      <Card><CardHeader><CardTitle>Gate Details</CardTitle></CardHeader><CardContent>Coming soon...</CardContent></Card>
    </div>
  );
}