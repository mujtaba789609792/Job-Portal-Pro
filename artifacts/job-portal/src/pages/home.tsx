import { Link } from "wouter";
import { useGetFeaturedJobs, useGetJobStats, getGetFeaturedJobsQueryKey, getGetJobStatsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Briefcase, Building2, TrendingUp, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: featuredJobs, isLoading: isJobsLoading } = useGetFeaturedJobs({ query: { queryKey: getGetFeaturedJobsQueryKey() } });
  const { data: stats, isLoading: isStatsLoading } = useGetJobStats({ query: { queryKey: getGetJobStatsQueryKey() } });

  return (
    <div className="space-y-12 pb-12">
      <section className="py-20 text-center space-y-6">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tighter text-foreground max-w-3xl mx-auto">
          The serious career platform for Pakistan's tech ecosystem
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Precise, purposeful, and data-rich. Connect with top companies, discover elite opportunities, and accelerate your tech career.
        </p>
        <div className="flex justify-center gap-4 pt-4">
          <Button asChild size="lg" className="h-12 px-8 text-base">
            <Link href="/jobs">Explore Jobs</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-12 px-8 text-base">
            <Link href="/register">Join the Platform</Link>
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard 
          title="Active Opportunities" 
          value={isStatsLoading ? <Skeleton className="h-8 w-16" /> : stats?.activeJobs || 0} 
          icon={Briefcase} 
        />
        <StatsCard 
          title="Total Processed" 
          value={isStatsLoading ? <Skeleton className="h-8 w-16" /> : stats?.totalApplications || 0} 
          icon={TrendingUp} 
        />
        <StatsCard 
          title="Companies Hiring" 
          value={isStatsLoading ? <Skeleton className="h-8 w-16" /> : "150+"} 
          icon={Building2} 
        />
        <StatsCard 
          title="Active Professionals" 
          value={isStatsLoading ? <Skeleton className="h-8 w-16" /> : "5,000+"} 
          icon={Users} 
        />
      </section>

      <section className="space-y-6">
        <div className="flex justify-between items-end">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight">Featured Opportunities</h2>
            <p className="text-muted-foreground">High-impact roles handpicked by our team.</p>
          </div>
          <Button asChild variant="ghost">
            <Link href="/jobs">View all jobs</Link>
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isJobsLoading ? (
            Array(3).fill(0).map((_, i) => (
              <Card key={i} className="h-48">
                <CardHeader>
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))
          ) : featuredJobs && featuredJobs.length > 0 ? (
            featuredJobs.slice(0, 3).map((job) => (
              <Card key={job.id} className="hover:border-primary/50 transition-colors flex flex-col">
                <CardHeader>
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <CardTitle className="line-clamp-1">{job.title}</CardTitle>
                      <CardDescription className="line-clamp-1 mt-1 font-medium">{job.company?.name || 'Confidential'}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="flex flex-wrap gap-2 text-sm text-muted-foreground mb-4">
                    <span className="bg-secondary px-2 py-1 rounded-md">{job.type}</span>
                    <span className="bg-secondary px-2 py-1 rounded-md">{job.location}</span>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button asChild className="w-full" variant="outline">
                    <Link href={`/jobs/${job.id}`}>View Details</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-12 text-center border rounded-lg bg-muted/20">
              <p className="text-muted-foreground">No featured jobs available at the moment.</p>
            </div>
          )}
        </div>
      </section>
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
