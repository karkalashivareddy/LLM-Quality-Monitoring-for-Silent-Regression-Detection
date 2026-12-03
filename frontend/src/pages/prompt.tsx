"use client";

import { useParams } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export function PromptPage() {
  const { projectId: _projectId, promptId } = useParams<{ projectId: string; promptId: string }>();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Prompt {promptId}</h1>
      <Card><CardHeader><CardTitle>Prompt Details</CardTitle></CardHeader><CardContent>Coming soon...</CardContent></Card>
    </div>
  );
}