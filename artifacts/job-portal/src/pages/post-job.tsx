import { useState } from "react";
import { Link, useLocation, Redirect } from "wouter";
import { useCreateJob, useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft } from "lucide-react";

export default function PostJob() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("full-time");
  const [locationStr, setLocationStr] = useState("");
  const [minStipend, setMinStipend] = useState("");
  const [maxStipend, setMaxStipend] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [requiredExperience, setRequiredExperience] = useState("");
  const [requiredDegree, setRequiredDegree] = useState("");

  const createJobMutation = useCreateJob();

  if (!user || (user.role !== 'company' && user.role !== 'admin')) {
    return <Redirect href="/dashboard" />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    createJobMutation.mutate(
      { 
        data: { 
          title, 
          description, 
          type, 
          location: locationStr,
          minStipend: minStipend ? parseInt(minStipend, 10) : undefined,
          maxStipend: maxStipend ? parseInt(maxStipend, 10) : undefined,
          eligibility,
          requiredExperience,
          requiredDegree,
          companyId: user.companyId || undefined
        } 
      },
      {
        onSuccess: (data) => {
          toast({ title: "Job Posted", description: "Your job listing has been created successfully." });
          setLocation(`/jobs/${data.id}`);
        },
        onError: (err: any) => {
          toast({
            variant: "destructive",
            title: "Failed to post job",
            description: err.message || "Please check your inputs and try again.",
          });
        },
      }
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Button asChild variant="ghost" size="sm" className="pl-0">
        <Link href="/dashboard"><ChevronLeft className="mr-2 h-4 w-4" /> Back to Dashboard</Link>
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">Post a New Job</h1>
        <p className="text-muted-foreground">Create a comprehensive listing to attract top talent.</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Job Details</CardTitle>
            <CardDescription>Provide clear, accurate information about the role.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Job Title <span className="text-destructive">*</span></Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. Senior Frontend Engineer" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Employment Type <span className="text-destructive">*</span></Label>
                  <Select value={type} onValueChange={setType} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full-time">Full-time</SelectItem>
                      <SelectItem value="part-time">Part-time</SelectItem>
                      <SelectItem value="internship">Internship</SelectItem>
                      <SelectItem value="remote">Remote</SelectItem>
                      <SelectItem value="onsite">On-site</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" value={locationStr} onChange={(e) => setLocationStr(e.target.value)} placeholder="e.g. Lahore, Remote" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minStipend">Min Salary/Stipend (PKR)</Label>
                  <Input id="minStipend" type="number" value={minStipend} onChange={(e) => setMinStipend(e.target.value)} placeholder="e.g. 50000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxStipend">Max Salary/Stipend (PKR)</Label>
                  <Input id="maxStipend" type="number" value={maxStipend} onChange={(e) => setMaxStipend(e.target.value)} placeholder="e.g. 150000" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Job Description</Label>
                <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the responsibilities, tech stack, and benefits..." className="h-32" />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-lg font-medium">Requirements</h3>
              
              <div className="space-y-2">
                <Label htmlFor="eligibility">General Eligibility</Label>
                <Input id="eligibility" value={eligibility} onChange={(e) => setEligibility(e.target.value)} placeholder="e.g. Must be a citizen of Pakistan" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="requiredExperience">Experience Required</Label>
                  <Input id="requiredExperience" value={requiredExperience} onChange={(e) => setRequiredExperience(e.target.value)} placeholder="e.g. 3+ years in React" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="requiredDegree">Degree Required</Label>
                  <Input id="requiredDegree" value={requiredDegree} onChange={(e) => setRequiredDegree(e.target.value)} placeholder="e.g. BS Computer Science" />
                </div>
              </div>
            </div>
            
            <div className="pt-6">
              <Button type="submit" className="w-full md:w-auto" disabled={createJobMutation.isPending}>
                {createJobMutation.isPending ? "Publishing..." : "Publish Job Listing"}
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}
