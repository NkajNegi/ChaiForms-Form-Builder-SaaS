"use client";

import { useState } from "react";
import { api } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import Link from "next/link";
import { Plus, Eye, BarChart3, Edit, Copy, Archive, Loader2, ShieldCheck, Sparkles, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { cn } from "~/lib/utils";

export default function DashboardPage() {
  const { data: meData } = api.auth.me.useQuery();
  const { data: forms = [], isLoading, refetch } = api.forms.listMyForms.useQuery();

  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");

  const cloneMutation = api.forms.clone.useMutation({
    onSuccess: () => {
      toast.success("Form cloned successfully!");
      refetch();
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to clone form");
    },
  });

  const archiveMutation = api.forms.archive.useMutation({
    onSuccess: () => {
      toast.success("Form archived successfully!");
      refetch();
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to archive form");
    },
  });

  const handleClone = (id: string) => {
    cloneMutation.mutate({ id });
  };

  const handleArchive = (id: string) => {
    if (confirm("Are you sure you want to archive this form? It will no longer accept responses.")) {
      archiveMutation.mutate({ id });
    }
  };

  const filteredForms = forms.filter((form: any) => {
    if (filter === "published") return form.isPublished;
    if (filter === "draft") return !form.isPublished;
    return true;
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-650" />
      </div>
    );
  }

  const isAdmin = meData?.user?.role === "admin";

  return (
    <div className="space-y-8">
      {/* Top dashboard header info bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-violet-600 to-indigo-650 bg-clip-text text-transparent">
            Your Dashboard
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage your creator forms, view live analytics charts, and dispatch webhooks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Button variant="outline" asChild className="border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 font-semibold h-9 text-xs">
              <Link href="/dashboard/admin">
                <ShieldCheck className="mr-1.5 h-4 w-4" /> Admin Console
              </Link>
            </Button>
          )}
          <Button asChild className="bg-violet-600 hover:bg-violet-700 text-white font-semibold h-9 text-xs">
            <Link href="/dashboard/forms/new">
              <Plus className="mr-1.5 h-4 w-4" /> Create Form
            </Link>
          </Button>
        </div>
      </div>

      {/* Filter tab bar */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex gap-1.5 bg-muted p-1 rounded-lg border text-xs">
          <button
            onClick={() => setFilter("all")}
            className={cn(
              "px-3 py-1.5 rounded-md font-semibold transition-all",
              filter === "all" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            All Forms ({forms.length})
          </button>
          <button
            onClick={() => setFilter("published")}
            className={cn(
              "px-3 py-1.5 rounded-md font-semibold transition-all",
              filter === "published" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Published ({forms.filter((f: any) => f.isPublished).length})
          </button>
          <button
            onClick={() => setFilter("draft")}
            className={cn(
              "px-3 py-1.5 rounded-md font-semibold transition-all",
              filter === "draft" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Drafts ({forms.filter((f: any) => !f.isPublished).length})
          </button>
        </div>
        
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Filtering list
        </div>
      </div>

      {/* Forms Grid list */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredForms.map((form: any) => (
          <Card key={form.id} className="flex flex-col justify-between border border-border/80 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            {form.fields.some((f: any) => f.type === "page_break") && (
              <div className="absolute top-0 right-0 bg-violet-100 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 text-[10px] font-bold px-2 py-0.5 rounded-bl border-l border-b border-violet-200/50 flex items-center gap-0.5">
                <Sparkles className="h-2.5 w-2.5" /> Wizard
              </div>
            )}
            <CardHeader className="pb-4">
              <div className="flex items-center gap-1.5 mb-2">
                <Badge variant={form.isPublished ? "default" : "secondary"} className={cn(form.isPublished && "bg-emerald-500 hover:bg-emerald-600 text-white")}>
                  {form.isPublished ? "Published" : "Draft"}
                </Badge>
                <Badge variant="outline" className="capitalize text-[10px]">
                  {form.visibility}
                </Badge>
                {form.password && (
                  <Badge variant="outline" className="text-[10px] text-amber-500 border-amber-500/20 bg-amber-500/5">
                    Locked
                  </Badge>
                )}
              </div>
              <CardTitle className="line-clamp-1 text-base font-bold text-foreground group-hover:text-violet-600 transition-colors">
                {form.title}
              </CardTitle>
              <CardDescription className="line-clamp-2 text-xs">
                {form.description || "No description provided."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="flex gap-2">
                <Button variant="outline" size="sm" asChild className="flex-1 text-xs h-8 border-border">
                  <Link href={`/dashboard/forms/${form.id}/edit`}>
                    <Edit className="mr-1 h-3 w-3 text-violet-600" /> Edit
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild className="flex-1 text-xs h-8 border-border">
                  <Link href={`/dashboard/forms/${form.id}/responses`}>
                    <BarChart3 className="mr-1 h-3 w-3 text-violet-600" /> Responses
                  </Link>
                </Button>
                {form.isPublished && (
                  <Button variant="outline" size="icon" asChild className="h-8 w-8 px-0 border-border">
                    <Link href={`/f/${form.slug}`} target="_blank" title="View live form">
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
              
              <div className="flex gap-2 pt-3 border-t border-border/60 text-xs">
                <button
                  className="flex-1 text-muted-foreground hover:text-foreground text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  onClick={() => handleClone(form.id)}
                  disabled={cloneMutation.isPending}
                >
                  {cloneMutation.isPending && cloneMutation.variables?.id === form.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Clone
                </button>
                <button
                  className="flex-1 text-muted-foreground hover:text-red-500 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  onClick={() => handleArchive(form.id)}
                  disabled={archiveMutation.isPending}
                >
                  {archiveMutation.isPending && archiveMutation.variables?.id === form.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Archive className="h-3.5 w-3.5" />
                  )}
                  Archive
                </button>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredForms.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 p-12 text-center bg-muted/5">
            <div className="rounded-full bg-violet-50 dark:bg-violet-950/20 p-3.5 text-violet-600">
              <Plus className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold">No forms match filter</h3>
            <p className="mb-6 text-xs text-muted-foreground max-w-sm mt-1">
              Create a new form or change the filter tabs to view drafts and published forms.
            </p>
            <Button asChild className="bg-violet-600 hover:bg-violet-750 text-white text-xs">
              <Link href="/dashboard/forms/new">Create Form</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
