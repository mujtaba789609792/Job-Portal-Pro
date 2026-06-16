import { useState, useEffect } from "react";
import { Redirect } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useUpdateUser, useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQueryClient } from "@tanstack/react-query";

export default function Profile() {
  const { user: authUser, setUser: setAuthUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  if (!authUser) {
    return <Redirect href="/login" />;
  }

  const { data: user, isLoading } = useGetMe({ 
    query: { queryKey: getGetMeQueryKey() } 
  });

  const updateUserMutation = useUpdateUser();

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    location: "",
    summary: "",
    github: "",
    linkedin: "",
    website: "",
    skills: "",
    university: "",
    degree: "",
    graduationYear: "",
    experience: ""
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        phone: user.phone || "",
        location: user.location || "",
        summary: user.summary || "",
        github: user.github || "",
        linkedin: user.linkedin || "",
        website: user.website || "",
        skills: user.skills || "",
        university: user.university || "",
        degree: user.degree || "",
        graduationYear: user.graduationYear ? user.graduationYear.toString() : "",
        experience: user.experience || ""
      });
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const payload = {
      ...formData,
      graduationYear: formData.graduationYear ? parseInt(formData.graduationYear, 10) : undefined
    };

    updateUserMutation.mutate(
      { id: user.id, data: payload },
      {
        onSuccess: (updatedUser) => {
          toast({ title: "Profile Updated", description: "Your profile has been saved successfully." });
          setAuthUser(updatedUser); // Update context
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        },
        onError: (err: any) => {
          toast({
            variant: "destructive",
            title: "Update failed",
            description: err.message || "Could not save profile changes.",
          });
        }
      }
    );
  };

  if (isLoading) return <div>Loading profile...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Your Profile</h1>
        <p className="text-muted-foreground">Manage your personal information and career details.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        <Card className="w-full md:w-64 shrink-0 border-none shadow-none bg-transparent">
          <CardContent className="flex flex-col items-center text-center p-0">
            <Avatar className="h-32 w-32 mb-4 border-4 border-background shadow-sm">
              <AvatarImage src={user?.avatar || ""} />
              <AvatarFallback className="text-4xl bg-primary text-primary-foreground">
                {user?.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <h2 className="text-xl font-bold">{user?.name}</h2>
            <p className="text-sm text-muted-foreground capitalize">{user?.role}</p>
            <p className="text-sm mt-2 truncate w-full">{user?.email}</p>
            <Button variant="outline" size="sm" className="mt-4 w-full" disabled>
              Change Avatar
            </Button>
          </CardContent>
        </Card>

        <Card className="flex-1">
          <form onSubmit={handleSubmit}>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" value={formData.name} onChange={handleChange} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" value={formData.phone} onChange={handleChange} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" value={formData.location} onChange={handleChange} placeholder="City, Country" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="summary">Professional Summary</Label>
                <Textarea id="summary" value={formData.summary} onChange={handleChange} placeholder="A short bio about your career goals and expertise..." className="h-24" />
              </div>

              <div className="pt-4 border-t">
                <h3 className="text-lg font-medium mb-4">Professional Profiles</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="linkedin">LinkedIn URL</Label>
                    <Input id="linkedin" value={formData.linkedin} onChange={handleChange} placeholder="https://linkedin.com/in/username" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="github">GitHub URL</Label>
                    <Input id="github" value={formData.github} onChange={handleChange} placeholder="https://github.com/username" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="website">Personal Website</Label>
                    <Input id="website" value={formData.website} onChange={handleChange} placeholder="https://yourdomain.com" />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <h3 className="text-lg font-medium mb-4">Education & Skills</h3>
                <div className="space-y-2 mb-4">
                  <Label htmlFor="skills">Skills (comma separated)</Label>
                  <Input id="skills" value={formData.skills} onChange={handleChange} placeholder="React, Node.js, Python, Project Management" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="university">University / Institute</Label>
                    <Input id="university" value={formData.university} onChange={handleChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="graduationYear">Graduation Year</Label>
                    <Input id="graduationYear" type="number" value={formData.graduationYear} onChange={handleChange} placeholder="YYYY" />
                  </div>
                  <div className="space-y-2 col-span-full">
                    <Label htmlFor="degree">Degree</Label>
                    <Input id="degree" value={formData.degree} onChange={handleChange} placeholder="e.g. BS Computer Science" />
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Button type="submit" disabled={updateUserMutation.isPending}>
                  {updateUserMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      </div>
    </div>
  );
}
