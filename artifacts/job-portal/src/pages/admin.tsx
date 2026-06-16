import { useAuth } from "@/contexts/AuthContext";
import { Redirect } from "wouter";
import { useGetAdminStats, useListAllUsers, useListAllJobs, useListAllEvents, useApproveJob, getGetAdminStatsQueryKey, getListAllJobsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Users, Briefcase, Calendar as CalendarIcon, Building2, CheckCircle } from "lucide-react";

export default function AdminPanel() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  if (!user || user.role !== 'admin') {
    return <Redirect href="/" />;
  }

  const { data: stats, isLoading: statsLoading } = useGetAdminStats({ query: { queryKey: getGetAdminStatsQueryKey() } });
  const { data: jobs, isLoading: jobsLoading } = useListAllJobs({ query: { queryKey: getListAllJobsQueryKey() } });
  const { data: users, isLoading: usersLoading } = useListAllUsers({ limit: 50 }); // Simplified for demo

  const approveJobMutation = useApproveJob();

  const handleApproveJob = (id: number) => {
    approveJobMutation.mutate(
      { id, data: { status: 'active' } },
      {
        onSuccess: () => {
          toast({ title: "Job Approved", description: "The job is now active on the platform." });
          queryClient.invalidateQueries({ queryKey: getListAllJobsQueryKey() });
        },
        onError: () => {
          toast({ title: "Error", description: "Could not approve job.", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Platform Administration</h1>
        <p className="text-muted-foreground">Monitor and manage the entire job portal ecosystem.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard title="Total Users" value={statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalUsers} icon={Users} />
        <StatsCard title="Jobs Posted" value={statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalJobs} icon={Briefcase} />
        <StatsCard title="Organizations" value={statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalCompanies} icon={Building2} />
        <StatsCard title="Events" value={statsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalEvents} icon={CalendarIcon} />
      </div>

      <Tabs defaultValue="jobs" className="w-full">
        <TabsList>
          <TabsTrigger value="jobs">Job Approvals</TabsTrigger>
          <TabsTrigger value="users">User Directory</TabsTrigger>
        </TabsList>
        
        <TabsContent value="jobs" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Job Listings Management</CardTitle>
              <CardDescription>Review and approve new job postings.</CardDescription>
            </CardHeader>
            <CardContent>
              {jobsLoading ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : jobs && jobs.length > 0 ? (
                <div className="space-y-4">
                  {jobs.map((job) => (
                    <div key={job.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                      <div className="space-y-1">
                        <div className="font-semibold">{job.title}</div>
                        <div className="text-sm text-muted-foreground flex gap-2 items-center">
                          <span className="font-medium text-foreground">{job.company?.name || 'Unknown'}</span>
                          <span>•</span>
                          <span>{job.type}</span>
                        </div>
                      </div>
                      <div className="mt-4 sm:mt-0 flex items-center gap-4">
                        <Badge variant={job.status === 'active' ? 'default' : job.status === 'pending' ? 'outline' : 'secondary'}
                               className={job.status === 'active' ? 'bg-green-500/10 text-green-700' : ''}>
                          {job.status}
                        </Badge>
                        {job.status === 'pending' && (
                          <Button size="sm" onClick={() => handleApproveJob(job.id)} disabled={approveJobMutation.isPending}>
                            <CheckCircle className="mr-2 h-4 w-4" /> Approve
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No jobs found in the system.</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>User Directory</CardTitle>
              <CardDescription>View all registered users.</CardDescription>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : users && users.users && users.users.length > 0 ? (
                <div className="space-y-4">
                  {users.users.map((u) => (
                    <div key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-semibold">{u.name}</div>
                        <div className="text-sm text-muted-foreground">{u.email}</div>
                      </div>
                      <div className="mt-2 sm:mt-0">
                        <Badge variant="secondary" className="capitalize">{u.role}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No users found.</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatsCard({ title, value, icon: Icon }: { title: string, value: React.ReactNode, icon: any }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}
