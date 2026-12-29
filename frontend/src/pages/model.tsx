"use client";

import { Link, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useModel } from "@/api/hooks";
import { ModelDetail } from "@/components/model-detail";

export function ModelPage() {
  const { projectId, modelId } = useParams<{ projectId: string; modelId: string }>();
  const { data: model, isLoading, error, refetch } = useModel(projectId!, modelId!);
  if (isLoading) return <div className="atlas-model-state" role="status"><Loader2 className="h-5 w-5 animate-spin" /> Loading model configuration…</div>;
  if (error || !model) return <section className="atlas-model-state" role="alert"><h1>Model unavailable</h1><p>This model could not be found in this project, or the service is unavailable.</p><div className="atlas-model-state__actions"><Button variant="outline" onClick={() => void refetch()}>Retry</Button><Link to={`/projects/${projectId}/models`}>Back to models</Link></div></section>;
  return <ModelDetail key={model.id} model={model} projectId={projectId!} />;
}
