"use client";

import { api } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import Link from "next/link";
import { Plus, Eye, BarChart3, Edit, Copy, Archive, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function DashboardPage() {
  const { data: forms = [], isLoading, refetch } = api.forms.listMyForms.useQuery();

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

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Your Forms</h2>
          <p className="text-muted-foreground">
            Manage your forms and view their responses.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/forms/new">
            <Plus className="mr-2 h-4 w-4" /> New Form
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {forms.map((form: any) => (
          <Card key={form.id} className="flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <Badge variant={form.isPublished ? "default" : "secondary"}>
                  {form.isPublished ? "Published" : "Draft"}
                </Badge>
                <div className="flex items-center gap-1.5">
                  {form.password && (
                    <Badge variant="outline" className="text-[10px] text-amber-500 border-amber-500/30">
                      Password Gated
                    </Badge>
                  )}
                  <Badge variant="outline" className="capitalize">
                    {form.visibility}
                  </Badge>
                </div>
              </div>
              <CardTitle className="line-clamp-1">{form.title}</CardTitle>
              <CardDescription className="line-clamp-2">
                {form.description || "No description"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Button variant="outline" size="sm" asChild className="flex-1">
                  <Link href={`/dashboard/forms/${form.id}/edit`}>
                    <Edit className="mr-1.5 h-3.5 w-3.5" /> Edit
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild className="flex-1">
                  <Link href={`/dashboard/forms/${form.id}/responses`}>
                    <BarChart3 className="mr-1.5 h-3.5 w-3.5" /> Data
                  </Link>
                </Button>
                {form.isPublished && (
                  <Button variant="ghost" size="sm" asChild className="px-2">
                    <Link href={`/f/${form.slug}`} target="_blank" title="View form">
                      <Eye className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
              </div>
              <div className="flex gap-2 pt-2 border-t text-xs">
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-1 text-muted-foreground hover:text-foreground h-8"
                  onClick={() => handleClone(form.id)}
                  disabled={cloneMutation.isPending}
                >
                  {cloneMutation.isPending && cloneMutation.variables?.id === form.id ? (
                    <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                  ) : (
                    <Copy className="mr-1.5 h-3 w-3" />
                  )}
                  Clone
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-1 text-muted-foreground hover:text-destructive h-8"
                  onClick={() => handleArchive(form.id)}
                  disabled={archiveMutation.isPending}
                >
                  {archiveMutation.isPending && archiveMutation.variables?.id === form.id ? (
                    <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                  ) : (
                    <Archive className="mr-1.5 h-3 w-3" />
                  )}
                  Archive
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {forms.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
            <div className="rounded-full bg-muted p-3">
              <Plus className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">No forms found</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              You haven't created any forms yet. Get started by creating your first form.
            </p>
            <Button asChild>
              <Link href="/dashboard/forms/new">Create Form</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
