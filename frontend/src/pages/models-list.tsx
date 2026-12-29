"use client";

import { useParams } from "react-router-dom";
import { ModelList } from "@/components/model-list";

export function ModelsListPage() {
  const { projectId } = useParams<{ projectId: string }>();
  return <ModelList projectId={projectId!} />;
}
