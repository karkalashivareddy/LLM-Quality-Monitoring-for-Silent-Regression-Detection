"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, UserPlus, Trash2, Settings, AlertTriangle, Shield, Info } from "lucide-react";
import { useProject, useProjectMembers, useAddMember, useRemoveMember, useUpdateMemberRole, useUpdateProject, useDeleteProject } from "@/api/hooks";
import { useAuth } from "@/contexts/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";

const ROLES = ["ADMIN", "EDITOR", "VIEWER"] as const;
type Role = typeof ROLES[number];

function getRoleBadgeVariant(role: string) {
  switch (role) {
    case "ADMIN":
      return "default";
    case "EDITOR":
      return "secondary";
    case "VIEWER":
      return "outline";
    default:
      return "outline";
  }
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function SettingsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { data: project, isLoading: projectLoading } = useProject(projectId!);
  const { data: members, isLoading: membersLoading } = useProjectMembers(projectId!);
  const addMemberMutation = useAddMember(projectId!);
  const removeMemberMutation = useRemoveMember(projectId!);
  const updateMemberRoleMutation = useUpdateMemberRole(projectId!);
  const updateProjectMutation = useUpdateProject(projectId!);
  const deleteProjectMutation = useDeleteProject();

  const requestedTab = searchParams.get("section");
  const activeTab = requestedTab === "members" || requestedTab === "danger" || requestedTab === "about" ? requestedTab : "general";
  const lastRequestedTab = useRef(activeTab);
  useEffect(() => { lastRequestedTab.current = activeTab; }, [activeTab]);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("VIEWER");
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{ id: string; email: string } | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingDescription, setEditingDescription] = useState("");
  const [isEditingGeneral, setIsEditingGeneral] = useState(false);

  if (projectLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!project) return <Card role="alert"><CardHeader><CardTitle>Project settings unavailable</CardTitle><CardDescription>This project could not be loaded or is not accessible.</CardDescription></CardHeader></Card>;

  const currentUserMember = members?.find(m => m.user_id === user?.id);
  const canManage = project.role === "ADMIN";

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addMemberMutation.isPending) return;
    try {
      await addMemberMutation.mutateAsync({ email: inviteEmail, role: inviteRole });
      toast({ title: "Member added", description: `${inviteEmail} was added as ${inviteRole}` });
      setInviteDialogOpen(false);
      setInviteEmail("");
      setInviteRole("VIEWER");
    } catch (error: any) {
      toast({ title: "Failed to invite", description: error.response?.data?.detail || "Unknown error", variant: "destructive" });
    }
  };

  const handleRemoveMember = async (memberId: string, memberEmail: string) => {
    if (memberId === user?.id || removeMemberMutation.isPending) return false;
    try {
      await removeMemberMutation.mutateAsync(memberId);
      toast({ title: "Member removed", description: `${memberEmail} has been removed from the project` });
      return true;
    } catch (error: any) {
      toast({ title: "Failed to remove", description: error?.message || "Unknown error", variant: "destructive" });
      return false;
    }
  };

  const handleRoleChange = async (memberId: string, newRole: Role, memberEmail: string) => {
    if (memberId === user?.id || updateMemberRoleMutation.isPending) return;
    try {
      await updateMemberRoleMutation.mutateAsync({ userId: memberId, role: newRole });
      toast({ title: "Role updated", description: `${memberEmail} is now ${newRole}` });
    } catch (error: any) {
      toast({ title: "Failed to update role", description: error?.message || "Unknown error", variant: "destructive" });
    }
  };

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (updateProjectMutation.isPending || !editingName.trim()) return;
    try {
      await updateProjectMutation.mutateAsync({ name: editingName, description: editingDescription });
      toast({ title: "Project updated", description: "General settings have been saved" });
      setIsEditingGeneral(false);
    } catch (error: any) {
      toast({ title: "Failed to update project", description: error?.message || "Unknown error", variant: "destructive" });
    }
  };

  const handleDeleteProject = async () => {
    if (deleteConfirmName !== project.name || deleteProjectMutation.isPending) return;
    try {
      await deleteProjectMutation.mutateAsync(projectId!);
      setDeleteDialogOpen(false);
      toast({ title: 'Project deleted', description: 'The project was deleted.' });
      navigate('/projects');
    } catch (error: any) {
      toast({ title: 'Failed to delete project', description: error?.message || 'Unknown error', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Settings for {project.name}</h1>
          <p className="text-muted-foreground">Manage project settings, members, and dangerous actions</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => {
        if ((v === "general" || v === "members" || v === "danger" || v === "about") && v !== lastRequestedTab.current) {
          lastRequestedTab.current = v;
          setSearchParams(v === "general" ? {} : { section: v });
        }
      }} className="space-y-4">
        <TabsList className="h-auto w-full grid grid-cols-2 gap-1 sm:grid-cols-4">
          <TabsTrigger value="general"><Settings className="mr-2 h-4 w-4" />General</TabsTrigger>
          <TabsTrigger value="members"><UserPlus className="mr-2 h-4 w-4" />Members</TabsTrigger>
          <TabsTrigger value="danger"><AlertTriangle className="mr-2 h-4 w-4" />Danger Zone</TabsTrigger>
          <TabsTrigger value="about"><Info className="mr-2 h-4 w-4" />About</TabsTrigger>
        </TabsList>

        {/* General Tab */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>Update project name and description</CardDescription>
            </CardHeader>
            <CardContent>
              {isEditingGeneral ? (
                <form onSubmit={handleUpdateProject} className="space-y-4 max-w-2xl">
                  <div className="space-y-2">
                    <Label htmlFor="name">Project Name</Label>
                    <Input
                      id="name"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      disabled={updateProjectMutation.isPending}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Input
                      id="description"
                      value={editingDescription}
                      onChange={(e) => setEditingDescription(e.target.value)}
                      disabled={updateProjectMutation.isPending}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" loading={updateProjectMutation.isPending}>Save Changes</Button>
                    <Button type="button" variant="outline" onClick={() => setIsEditingGeneral(false)} disabled={updateProjectMutation.isPending}>Cancel</Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4 max-w-2xl">
                  <div className="space-y-2">
                    <Label className="text-muted-foreground">Project Name</Label>
                    <p className="text-lg font-medium">{project.name}</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-muted-foreground">Description</Label>
                    <p>{project.description || "No description provided"}</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-muted-foreground">Slug (Read-only)</Label>
                    <p className="font-mono text-sm bg-muted px-2 py-1 rounded">{project.id}</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-muted-foreground">Created</Label>
                    <p>{formatDate(project.created_at)}</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-muted-foreground">Your Role</Label>
                    <Badge variant={getRoleBadgeVariant(currentUserMember?.role || "")}>{currentUserMember?.role || "Unknown"}</Badge>
                  </div>
                  {canManage && <Button variant="outline" onClick={() => { setEditingName(project.name); setEditingDescription(project.description); setIsEditingGeneral(true); }}>
                    Edit Settings
                  </Button>}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Members Tab */}
        <TabsContent value="members">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-semibold">Project Members</h2>
              <p className="text-muted-foreground text-sm">Manage project members and their roles</p>
            </div>
            {canManage && <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
              <DialogTrigger asChild>
                <Button><UserPlus className="mr-2 h-4 w-4" />Add Member</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Member</DialogTitle>
                  <DialogDescription>Add an existing account by email. No invitation email is sent.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleInviteSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invite-email">Email</Label>
                    <Input
                      id="invite-email"
                      type="email"
                      placeholder="member@example.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      required
                      disabled={addMemberMutation.isPending}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="invite-role">Role</Label>
                    <Select value={inviteRole} onValueChange={(v) => { const val = String(v); if (val==="ADMIN"||val==="EDITOR"||val==="VIEWER") setInviteRole(val); }} disabled={addMemberMutation.isPending}>
                      <SelectTrigger id="invite-role"><SelectValue placeholder="Select role" /></SelectTrigger>
                      <SelectContent>
                        {ROLES.map(role => (
                          <SelectItem key={role} value={role}>{role}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setInviteDialogOpen(false)} disabled={addMemberMutation.isPending}>Cancel</Button>
                    <Button type="submit" loading={addMemberMutation.isPending}>Add Member</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>}
          </div>

          {membersLoading ? (
            <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members?.map(member => (
                      <TableRow key={(member as any).userId ?? (member as any).user_id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-primary">{String((member as any).email ?? (member as any).userId ?? "?").charAt(0).toUpperCase()}</span>
                            </div>
                            <div>
                              <p className="font-medium">{((member as any).email ?? (member as any).userId ?? "")}</p>
                              {(((member as any).userId ?? (member as any).user_id) === user?.id) && <span className="text-xs text-muted-foreground">(You)</span>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getRoleBadgeVariant(member.role)}>{member.role}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {canManage && member.user_id !== user?.id && <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0" aria-label={`Manage ${member.email}`}>
                                <Settings className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Change Role</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              {ROLES.map(role => (
                                <DropdownMenuItem
                                  key={role}
                                  onClick={() => { const uid = String((member as any).userId ?? (member as any).user_id ?? ""); handleRoleChange(uid, role, String((member as any).email ?? uid)); }}
                                  disabled={(member.role === role) || (String((member as any).userId ?? (member as any).user_id ?? "") === String(user?.id ?? "")) || removeMemberMutation.isPending || updateMemberRoleMutation.isPending}
                                  className={member.role === role ? "text-muted-foreground" : ""}
                                >
                                  {role} {member.role === role && "(current)"}
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => { setRemoveTarget({ id: member.user_id, email: member.email }); }}
                                disabled={(String((member as any).userId ?? (member as any).user_id ?? "") === String(user?.id ?? "")) || removeMemberMutation.isPending}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="mr-2 h-4 w-4" />Remove
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {(!members || members.length === 0) && (
                  <div className="flex flex-col items-center justify-center p-8 text-center">
                    <UserPlus className="h-12 w-12 text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No members yet</p>
                    {canManage && <Button className="mt-4" onClick={() => setInviteDialogOpen(true)}>Add First Member</Button>}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Danger Zone Tab */}
        <TabsContent value="danger">
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <Shield className="h-5 w-5" />Danger Zone
              </CardTitle>
              <CardDescription>Irreversible and destructive actions. Proceed with caution.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                <h3 className="font-semibold text-destructive mb-2">Delete Project</h3>
                <p className="text-sm text-muted-foreground mb-4">Delete this project and its memberships. The current backend does not purge associated evaluation data. This action cannot be undone through the application.</p>
                {canManage && <AlertDialog open={deleteDialogOpen} onOpenChange={(open) => { if (!deleteProjectMutation.isPending) { setDeleteDialogOpen(open); if (!open) setDeleteConfirmName(""); } }}>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive"><Trash2 className="mr-2 h-4 w-4" />Delete Project</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will delete project <strong>"{project.name}"</strong> and its memberships. Associated records may remain in storage.
                        Please type the project name to confirm.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-2">
                      <Label htmlFor="delete-confirm" className="text-sm">Type project name to confirm</Label>
                      <Input
                        id="delete-confirm"
                        value={deleteConfirmName}
                        onChange={(e) => setDeleteConfirmName(e.target.value)}
                        placeholder={project.name}
                        disabled={deleteProjectMutation.isPending}
                      />
                    </div>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={(event) => { event.preventDefault(); void handleDeleteProject(); }}
                        disabled={deleteConfirmName !== project.name || deleteProjectMutation.isPending}
                      >
                        Delete Project
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <AlertDialog open={removeTarget !== null} onOpenChange={(open) => { if (!open && !removeMemberMutation.isPending) setRemoveTarget(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove project member?</AlertDialogTitle>
              <AlertDialogDescription>{removeTarget?.email} will lose access to {project.name}. Their account will remain active.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={removeMemberMutation.isPending}>Cancel</AlertDialogCancel>
              <AlertDialogAction disabled={removeMemberMutation.isPending} onClick={(event) => { event.preventDefault(); if (removeTarget) void handleRemoveMember(removeTarget.id, removeTarget.email).then((success) => { if (success) setRemoveTarget(null); }); }}>Remove member</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <TabsContent value="about">
          <Card>
            <CardHeader>
              <CardTitle>About LLMQ</CardTitle>
              <CardDescription>Project information and source attribution</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <p className="font-medium">Project owner</p>
                <p className="text-muted-foreground">Karkala Shiva Reddy</p>
              </div>
              <div>
                <p className="font-medium">Source repository</p>
                <a
                  className="text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub · LLM Quality Monitoring for Silent Regression Detection
                </a>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
