import { Link, useParams } from "wouter";
import { useGetJob, useCreateApplication, getGetJobQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, MapPin, Briefcase, DollarSign, Calendar, Clock, GraduationCap, ChevronLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export default function JobDetail() {
  const { id } = useParams();
  const jobId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");

  const { data: job, isLoading } = useGetJob(jobId, { 
    query: { enabled: !!jobId, queryKey: getGetJobQueryKey(jobId) } 
  });

  const applyMutation = useCreateApplication();

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({ title: "Authentication required", description: "Please log in to apply.", variant: "destructive" });
      return;
    }

    applyMutation.mutate(
      { data: { jobId, coverLetter, resumeUrl } },
      {
        onSuccess: () => {
          toast({ title: "Application submitted", description: "You have successfully applied for this job." });
          setOpen(false);
        },
        onError: (err: any) => {
          toast({ title: "Application failed", description: err.message || "Something went wrong.", variant: "destructive" });
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/2 mb-2" />
            <Skeleton className="h-6 w-1/4" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold">Job not found</h2>
        <Button asChild className="mt-4" variant="outline"><Link href="/jobs">Back to Jobs</Link></Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Button asChild variant="ghost" size="sm" className="pl-0">
        <Link href="/jobs"><ChevronLeft className="mr-2 h-4 w-4" /> Back to Jobs</Link>
      </Button>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-3xl font-bold">{job.title}</CardTitle>
                  <CardDescription className="text-lg mt-2 font-medium text-foreground flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-muted-foreground" />
                    {job.company?.name || "Confidential Company"}
                  </CardDescription>
                </div>
                {job.status === "active" ? (
                  <Badge variant="default" className="bg-green-500/10 text-green-700 hover:bg-green-500/20">Active</Badge>
                ) : (
                  <Badge variant="secondary">Closed</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm">
                <div className="space-y-1">
                  <div className="text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3"/> Location</div>
                  <div className="font-medium">{job.location || "Not specified"}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-muted-foreground flex items-center gap-1"><Briefcase className="h-3 w-3"/> Type</div>
                  <div className="font-medium capitalize">{job.type.replace("-", " ")}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-muted-foreground flex items-center gap-1"><DollarSign className="h-3 w-3"/> Stipend/Salary</div>
                  <div className="font-medium">
                    {job.minStipend && job.maxStipend ? `${job.minStipend} - ${job.maxStipend}` : job.minStipend ? `From ${job.minStipend}` : job.maxStipend ? `Up to ${job.maxStipend}` : "Not disclosed"}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3"/> Deadline</div>
                  <div className="font-medium">{job.deadline ? new Date(job.deadline).toLocaleDateString() : "Open until filled"}</div>
                </div>
              </div>

              <Separator className="my-6" />

              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Job Description</h3>
                  <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground whitespace-pre-wrap">
                    {job.description || "No description provided."}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {job.eligibility && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><GraduationCap className="h-4 w-4"/> Eligibility</h3>
                      <p className="text-sm text-muted-foreground">{job.eligibility}</p>
                    </div>
                  )}
                  {job.requiredExperience && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><Clock className="h-4 w-4"/> Experience Required</h3>
                      <p className="text-sm text-muted-foreground">{job.requiredExperience}</p>
                    </div>
                  )}
                  {job.requiredDegree && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><GraduationCap className="h-4 w-4"/> Degree Required</h3>
                      <p className="text-sm text-muted-foreground">{job.requiredDegree}</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="w-full md:w-80 space-y-6">
          <Card>
            <CardContent className="p-6">
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full h-12 text-lg font-semibold" disabled={job.status !== "active"}>
                    {job.status === "active" ? "Apply Now" : "Applications Closed"}
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Apply for {job.title}</DialogTitle>
                    <DialogDescription>Submit your application to {job.company?.name || "this company"}.</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleApply} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="resumeUrl">Resume URL</Label>
                      <Input id="resumeUrl" placeholder="Link to your resume (e.g. Google Drive, PDF)" value={resumeUrl} onChange={e => setResumeUrl(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="coverLetter">Cover Letter (Optional)</Label>
                      <Textarea id="coverLetter" placeholder="Why are you a good fit?" value={coverLetter} onChange={e => setCoverLetter(e.target.value)} className="h-32" />
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={applyMutation.isPending}>
                        {applyMutation.isPending ? "Submitting..." : "Submit Application"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Posted Date</span>
                  <span className="font-medium">{new Date(job.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Applicants</span>
                  <span className="font-medium">{job.applicationCount || 0}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {job.company && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">About the Company</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="font-semibold text-base">{job.company.name}</div>
                  {job.company.industry && <div className="text-sm text-muted-foreground">{job.company.industry}</div>}
                </div>
                {job.company.description && (
                  <p className="text-sm text-muted-foreground line-clamp-4">{job.company.description}</p>
                )}
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/companies/${job.company.id}`}>View Company Profile</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
