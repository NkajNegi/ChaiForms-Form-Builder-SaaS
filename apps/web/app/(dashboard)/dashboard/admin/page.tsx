"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { toast } from "sonner";
import { Loader2, Users, ShieldAlert, BarChart4, FolderHeart, Trash2, ShieldCheck, ArrowLeft, RefreshCw } from "lucide-react";
import { cn } from "~/lib/utils";

export default function AdminDashboardPage() {
  const router = useRouter();
  
  // 1. Verify user role
  const { data: meData, isLoading: isMeLoading } = api.auth.me.useQuery();
  
  // 2. Fetch admin data
  const { data: stats, isLoading: isStatsLoading, refetch: refetchStats } = api.admin.getPlatformStats.useQuery(undefined, {
    enabled: meData?.user?.role === "admin",
  });
  
  const { data: users, isLoading: isUsersLoading, refetch: refetchUsers } = api.admin.listAllUsers.useQuery(undefined, {
    enabled: meData?.user?.role === "admin",
  });

  const { data: forms, isLoading: isFormsLoading, refetch: refetchForms } = api.admin.listAllForms.useQuery(undefined, {
    enabled: meData?.user?.role === "admin",
  });

  // 3. Mutations
  const deleteForm = api.admin.deleteForm.useMutation({
    onSuccess: () => {
      toast.success("Form deleted successfully!");
      refetchForms();
      refetchStats();
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to delete form");
    },
  });

  const updateUserRole = api.admin.updateUserRole.useMutation({
    onSuccess: () => {
      toast.success("User role updated successfully!");
      refetchUsers();
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update user role");
    },
  });

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchStats(), refetchUsers(), refetchForms()]);
    setRefreshing(false);
    toast.success("Admin stats refreshed!");
  };

  const handleDeleteForm = (formId: string) => {
    if (confirm("Are you sure you want to permanently delete this form? This action is irreversible.")) {
      deleteForm.mutate({ id: formId });
    }
  };

  const handleRoleChange = (userId: string, newRole: string) => {
    updateUserRole.mutate({ id: userId, role: newRole });
  };

  // Auth checks
  if (isMeLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    );
  }

  if (!meData?.user || meData.user.role !== "admin") {
    return (
      <div className="mx-auto max-w-md text-center py-20 space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/20 text-red-600">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Access Denied</h1>
        <p className="text-muted-foreground text-sm">
          You do not have administrative privileges to access the Platform Administration dashboard.
        </p>
        <Button variant="outline" onClick={() => router.push("/dashboard")}>
          Go to Dashboard
        </Button>
      </div>
    );
  }

  const isLoadingData = isStatsLoading || isUsersLoading || isFormsLoading;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b pb-4 gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-red-600 to-amber-600 bg-clip-text text-transparent flex items-center gap-2">
              Platform Admin Dashboard
            </h1>
            <p className="text-xs text-muted-foreground">Manage users, forms, sessions, and system metrics.</p>
          </div>
        </div>
        
        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing || isLoadingData} className="h-8 text-xs font-semibold">
          <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", (refreshing || isLoadingData) && "animate-spin")} />
          Refresh Stats
        </Button>
      </div>

      {/* Metrics Grid */}
      {isLoadingData ? (
        <div className="grid gap-4 md:grid-cols-4 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <Card key={n} className="border border-border/80">
              <CardHeader className="h-24 bg-muted/40" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="border border-border/80 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardDescription className="text-xs font-bold uppercase tracking-wider">Total Creators</CardDescription>
              <Users className="h-4 w-4 text-violet-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
              <p className="text-[10px] text-muted-foreground mt-1">Registered creator accounts</p>
            </CardContent>
          </Card>
          <Card className="border border-border/80 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardDescription className="text-xs font-bold uppercase tracking-wider">Total Forms</CardDescription>
              <FolderHeart className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalForms || 0}</div>
              <p className="text-[10px] text-muted-foreground mt-1">Forms created across platform</p>
            </CardContent>
          </Card>
          <Card className="border border-border/80 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardDescription className="text-xs font-bold uppercase tracking-wider">Total Responses</CardDescription>
              <BarChart4 className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalResponses || 0}</div>
              <p className="text-[10px] text-muted-foreground mt-1">Form answers submitted</p>
            </CardContent>
          </Card>
          <Card className="border border-border/80 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardDescription className="text-xs font-bold uppercase tracking-wider">Active Sessions</CardDescription>
              <ShieldCheck className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.activeSessions || 0}</div>
              <p className="text-[10px] text-muted-foreground mt-1">Active logged-in sessions</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content Area */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Users Management */}
        <Card className="border border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Registered Users</CardTitle>
            <CardDescription>Manage user roles and elevate permissions.</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[400px] overflow-y-auto">
            {isLoadingData ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(users || []).map((user: any) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="font-semibold text-sm">{user.fullName}</div>
                        <div className="text-xs text-muted-foreground">{user.email}</div>
                      </TableCell>
                      <TableCell className="capitalize text-xs font-semibold">
                        {user.role}
                      </TableCell>
                      <TableCell className="text-right">
                        <Select
                          value={user.role}
                          onValueChange={(val) => handleRoleChange(user.id, val)}
                          disabled={user.id === meData.user.id} // Cannot demote yourself
                        >
                          <SelectTrigger className="h-8 text-xs w-[100px] ml-auto">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user">User</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Forms Management */}
        <Card className="border border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">All Platform Forms</CardTitle>
            <CardDescription>Monitor and remove inappropriate or expired forms.</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[400px] overflow-y-auto">
            {isLoadingData ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Form Details</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(forms || []).map((form: any) => (
                    <TableRow key={form.id}>
                      <TableCell>
                        <div className="font-semibold text-sm line-clamp-1">{form.title}</div>
                        <div className="text-xs text-muted-foreground font-mono">/f/{form.slug}</div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                          form.isPublished 
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20" 
                            : "bg-amber-50 text-amber-600 dark:bg-amber-950/20"
                        )}>
                          {form.isPublished ? "Active" : "Draft"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-600 hover:bg-red-50"
                          onClick={() => handleDeleteForm(form.id)}
                          disabled={deleteForm.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
