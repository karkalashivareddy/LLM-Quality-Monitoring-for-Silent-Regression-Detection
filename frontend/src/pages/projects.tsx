"use client";

import { useProjects, useCreateProject } from "@/api/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Plus, FolderOpen, Loader2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { PaginatedResponse, Project } from "@/api/hooks";

export function ProjectsPage() {
  const { data: projects, isLoading, error } = useProjects();
  const createProject = useCreateProject();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const project = await createProject.mutateAsync({ name, description });
      setShowCreate(false);
      setName("");
      setDescription("");
      navigate(`/projects/${project.id}`);
    } catch (err) {
      console.error("Failed to create project:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load projects</p>
      </div>
    );
  }

  const projectItems: Project[] = Array.isArray(projects)
    ? projects
    : ((projects as PaginatedResponse<Project> | undefined)?.items ?? []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-display font-bold">Projects</h1>
        <Button onClick={() => setShowCreate(true)}><Plus className="mr-2 h-4 w-4" />New Project</Button>
      </div>

      {showCreate && (
        <Card className="animate-in">
          <CardHeader>
            <CardTitle>Create New Project</CardTitle>
          </CardHeader>
          <form onSubmit={handleCreate} className="space-y-4 p-6">
            <Input
              label="Project Name"
              placeholder="My LLM Evaluation Project"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Description"
              placeholder="Optional description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <CardFooter className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" loading={createProject.isPending}>
                {createProject.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Create Project
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projectItems.map((project) => (
          <Card key={project.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate(`/projects/${project.id}`)}>
            <CardHeader>
              <CardTitle>{project.name}</CardTitle>
              <CardDescription>{project.description || "No description"}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Role: {project.role}</span>
                <span>{new Date(project.created_at).toLocaleDateString()}</span>
              </div>
            </CardContent>
            <CardFooter className="justify-end">
              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/projects/${project.id}`); }}>
                Open <FolderOpen className="ml-1 h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        ))}
        {projectItems.length === 0 && (
          <Card className="col-span-full text-center py-12">
            <CardTitle>No projects yet</CardTitle>
            <CardDescription>Create your first project to get started</CardDescription>
          </Card>
        )}
      </div>
    </div>
  );
}