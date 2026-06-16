import { useAuth } from "@/contexts/AuthContext";
import { Link, Redirect } from "wouter";
import { useGetUserApplications, useListNotifications, getGetUserApplicationsQueryKey, useMarkNotificationRead } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Clock, XCircle, Bell, Briefcase, ChevronRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  if (!user) {
    return <Redirect href="/login" />;
  }

  const { data: applications, isLoading: appsLoading } = useGetUserApplications(user.id, {
    query: { enabled: !!user.id, queryKey: getGetUserApplicationsQueryKey(user.id) }
  });

  const { data: notifications, isLoading: notifsLoading } = useListNotifications();

  const markReadMutation = useMarkNotificationRead();

  const handleMarkRead = (id: number) => {
    markReadMutation.mutate(
      { data: { read: true } },
      // Note: The API schema doesn't specify an ID for this endpoint in the generated code, 
      // this might need adjustment depending on the actual API implementation.
      // Assuming a generic invalidate for now.
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notifications"] }) }
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'hired': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-destructive" />;
      default: return <Clock className="h-4 w-4 text-amber-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'hired': return <Badge className="bg-green-500/10 text-green-700 hover:bg-green-500/20">Hired</Badge>;
      case 'rejected': return <Badge variant="destructive">Rejected</Badge>;
      case 'shortlisted': return <Badge className="bg-blue-500/10 text-blue-700 hover:bg-blue-500/20">Shortlisted</Badge>;
      case 'reviewing': return <Badge variant="secondary">Reviewing</Badge>;
      default: return <Badge variant="outline">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {user.name}. Here's your career activity.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{applications?.length || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Applications</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {applications?.filter(a => ['pending', 'reviewing', 'shortlisted'].includes(a.status)).length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Unread Notifications</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {notifications?.filter(n => !n.read).length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="applications" className="w-full">
        <TabsList>
          <TabsTrigger value="applications">My Applications</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>
        
        <TabsContent value="applications" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Application History</CardTitle>
              <CardDescription>Track the status of jobs you've applied for.</CardDescription>
            </CardHeader>
            <CardContent>
              {appsLoading ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : applications && applications.length > 0 ? (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <div key={app.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                      <div className="space-y-1">
                        <Link href={`/jobs/${app.jobId}`} className="font-semibold hover:underline flex items-center gap-2">
                          {app.job?.title || 'Unknown Job'}
                        </Link>
                        <div className="text-sm text-muted-foreground">
                          Applied on {new Date(app.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="mt-4 sm:mt-0 flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(app.status)}
                          {getStatusBadge(app.status)}
                        </div>
                        <Button asChild variant="ghost" size="icon">
                          <Link href={`/jobs/${app.jobId}`}><ChevronRight className="h-4 w-4" /></Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">You haven't applied to any jobs yet.</p>
                  <Button asChild variant="outline" className="mt-4">
                    <Link href="/jobs">Browse Jobs</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Stay updated on your career progress.</CardDescription>
            </CardHeader>
            <CardContent>
              {notifsLoading ? (
                <div className="space-y-4">
                  {[1,2].map(i => <Skeleton key={i} className="h-16 w-full" />)}
                </div>
              ) : notifications && notifications.length > 0 ? (
                <div className="space-y-4">
                  {notifications.map((notif) => (
                    <div key={notif.id} className={`p-4 border rounded-lg flex items-start gap-4 ${!notif.read ? 'bg-primary/5 border-primary/20' : ''}`}>
                      <div className="mt-1">
                        <Bell className={`h-5 w-5 ${!notif.read ? 'text-primary' : 'text-muted-foreground'}`} />
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className={`text-sm ${!notif.read ? 'font-semibold' : ''}`}>{notif.message}</p>
                        <p className="text-xs text-muted-foreground">{new Date(notif.createdAt).toLocaleDateString()}</p>
                      </div>
                      {!notif.read && (
                        <Button variant="ghost" size="sm" onClick={() => handleMarkRead(notif.id)}>
                          Mark read
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No new notifications.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
