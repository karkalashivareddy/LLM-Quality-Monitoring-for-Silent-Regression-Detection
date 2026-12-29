"use client";

import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, CalendarDays, FolderOpen, Loader2, Plus, RefreshCw } from "lucide-react";
import { useCreateProject, useProjects } from "@/api/hooks";
import type { PaginatedResponse, Project } from "@/api/hooks";
import { ApiError } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

function readableDate(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function ProjectsPage() {
  const { data: projects, isLoading, error, refetch } = useProjects();
  const createProject = useCreateProject();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [createError, setCreateError] = useState("");
  const [nameError, setNameError] = useState("");
  const submitting = useRef(false);
  const projectItems: Project[] = Array.isArray(projects) ? projects : ((projects as PaginatedResponse<Project> | undefined)?.items ?? []);

  const closeCreate = () => {
    if (submitting.current) return;
    setShowCreate(false);
    setName("");
    setDescription("");
    setCreateError("");
    setNameError("");
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting.current) return;
    const cleanName = name.trim();
    if (!cleanName) { setNameError("Enter a project name."); return; }
    if (cleanName.length > 200) { setNameError("Use 200 characters or fewer."); return; }
    setNameError("");
    setCreateError("");
    submitting.current = true;
    try {
      const project = await createProject.mutateAsync({ name: cleanName, description: description.trim() });
      setShowCreate(false);
      setName("");
      setDescription("");
      navigate(`/projects/${encodeURIComponent(project.id)}`);
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : undefined;
      setCreateError(status === 409 ? "A project with this name already exists. Choose another name." : status === 400 || status === 422 ? "Check the project name and description, then try again." : "Project could not be created. Check your connection and try again.");
    } finally {
      submitting.current = false;
    }
  };

  return (
    <div className="atlas-projects-page space-y-5">
      <header className="atlas-projects-header" onPointerMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--atlas-pointer-x", `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
      }}>
        <div className="atlas-projects-header__copy">
          <h1 className="font-display">Projects</h1>
          <p>Open a research notebook to inspect its evidence and evaluations.</p>
          {!isLoading && !error && projectItems.length > 0 && <Button onClick={() => setShowCreate(true)}><Plus className="size-4" aria-hidden="true" />New Project</Button>}
        </div>
        <div className="atlas-projects-header__art" aria-hidden="true"><img src="/art/living-atlas-archive.webp" alt="" /></div>
      </header>

      {isLoading ? <section className="atlas-projects-state" role="status" aria-live="polite"><Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" /><span>Loading projects…</span></section>
        : error ? <section role="alert" className="atlas-projects-state atlas-projects-state--error"><div><h2 className="font-display text-2xl">Projects could not be loaded</h2><p>Check your connection or account access and try again.</p></div><Button variant="outline" onClick={() => void refetch()}><RefreshCw className="size-4" aria-hidden="true" />Retry projects</Button></section>
          : projectItems.length === 0 ? <section className="atlas-projects-empty" aria-labelledby="atlas-projects-empty-title"><img className="atlas-projects-empty__art" src="/art/prompt-manuscript.svg" alt="" /><div><h2 id="atlas-projects-empty-title" className="font-display">Begin an observatory</h2><p>Create a project to organize cases, prompts, models and paired evaluations.</p><Button onClick={() => setShowCreate(true)}><Plus className="size-4" aria-hidden="true" />New Project</Button></div></section>
            : <section className="atlas-project-grid" aria-label="Project collection">{projectItems.map((project) => {
              const date = readableDate(project.created_at);
              return <Link key={project.id} to={`/projects/${encodeURIComponent(project.id)}`} className="atlas-project-card group">
                <div className="atlas-project-card__top"><FolderOpen className="size-5" strokeWidth={1.5} aria-hidden="true" /><span>{project.role ? `${project.role.toLowerCase()} access` : "Project"}</span></div>
                <h2 className="atlas-project-card__name">{project.name}</h2>
                {project.description && <p className="atlas-project-card__description">{project.description}</p>}
                <div className="atlas-project-card__footer"><span>{date && <><CalendarDays className="size-3.5" aria-hidden="true" />Created {date}</>}</span><span className="atlas-project-card__open">Open project <ArrowUpRight className="size-4" aria-hidden="true" /></span></div>
              </Link>;
            })}</section>}

      <Dialog open={showCreate} onOpenChange={(open) => { if (!open) closeCreate(); }}>
        <DialogContent className="atlas-project-create max-h-[min(90svh,680px)] w-[min(calc(100vw-28px),520px)] overflow-y-auto p-6 sm:p-8" onEscapeKeyDown={(event) => { if (submitting.current) event.preventDefault(); }} onPointerDownOutside={(event) => { if (submitting.current) event.preventDefault(); }}>
          <DialogHeader className="pr-5"><DialogTitle className="font-display text-2xl">Create New Project</DialogTitle><DialogDescription>Give this notebook a name. You can add evaluation materials after opening it.</DialogDescription></DialogHeader>
          <form onSubmit={handleCreate} className="atlas-project-create__form space-y-4">
            <Input label="Project Name" autoFocus autoComplete="off" maxLength={200} value={name} onChange={(event) => { setName(event.target.value); if (nameError) setNameError(""); }} error={nameError} disabled={createProject.isPending} required />
            <Input label="Description" maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} helperText="Optional · up to 2,000 characters" disabled={createProject.isPending} />
            {createError && <p className="atlas-project-create__error" role="alert">{createError}</p>}
            <div className="atlas-project-create__actions"><Button type="button" variant="outline" onClick={closeCreate} disabled={createProject.isPending}>Cancel</Button><Button type="submit" loading={createProject.isPending}>Create Project</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
