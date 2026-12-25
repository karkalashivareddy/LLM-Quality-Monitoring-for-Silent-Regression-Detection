"use client";

import { useParams, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ModelList } from "@/components/model-list";

export function ModelsListPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  const handleModelSelect = (model: { id: string }) => {
    navigate(`/projects/${projectId}/models/${model.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">Models</h1>
        <div>
          <Button variant="ghost" size="icon" aria-label="Back to project overview" onClick={() => navigate(-1)} className="h-8 w-8">
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Models</CardTitle>
        </CardHeader>
        <CardContent>
          <ModelList projectId={projectId!} onModelSelect={handleModelSelect} />
        </CardContent>
      </Card>
    </div>
  );
}
