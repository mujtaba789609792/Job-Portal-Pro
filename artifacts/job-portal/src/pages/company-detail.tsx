import { Link, useParams } from "wouter";
import { useGetCompany, getGetCompanyQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Globe, Mail, Phone, ChevronLeft, Building2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function CompanyDetail() {
  const { id } = useParams();
  const companyId = parseInt(id || "0", 10);

  const { data: company, isLoading } = useGetCompany(companyId, { 
    query: { enabled: !!companyId, queryKey: getGetCompanyQueryKey(companyId) } 
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Card>
          <CardHeader className="flex flex-row items-center gap-6">
            <Skeleton className="h-24 w-24 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-8 w-1/3" />
              <Skeleton className="h-4 w-1/4" />
            </div>
          </CardHeader>
        </Card>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold">Company not found</h2>
        <Button asChild className="mt-4" variant="outline"><Link href="/companies">Back to Companies</Link></Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <Button asChild variant="ghost" size="sm" className="pl-0">
        <Link href="/companies"><ChevronLeft className="mr-2 h-4 w-4" /> Back to Directory</Link>
      </Button>

      <Card className="border-none shadow-none bg-transparent">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <Avatar className="h-32 w-32 rounded-xl border bg-card shadow-sm">
            <AvatarImage src={company.logo || ""} alt={company.name} className="object-contain p-2" />
            <AvatarFallback className="rounded-xl text-3xl font-bold bg-muted text-muted-foreground">
              {company.name.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 space-y-4">
            <div>
              <h1 className="text-4xl font-bold tracking-tight">{company.name}</h1>
              <div className="flex items-center gap-3 mt-2 text-muted-foreground">
                <span className="capitalize font-medium text-primary">{company.type}</span>
                {company.industry && (
                  <>
                    <span>•</span>
                    <span>{company.industry}</span>
                  </>
                )}
              </div>
            </div>
            
            {company.tagline && (
              <p className="text-xl text-foreground font-medium italic">"{company.tagline}"</p>
            )}

            <div className="flex flex-wrap gap-4 text-sm">
              {company.location && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{company.location}</span>
                </div>
              )}
              {company.website && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Globe className="h-4 w-4" />
                  <a href={company.website.startsWith('http') ? company.website : `https://${company.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">
                    {company.website.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              {company.email && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <a href={`mailto:${company.email}`} className="hover:text-primary hover:underline">
                    {company.email}
                  </a>
                </div>
              )}
              {company.phone && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4" />
                  <span>{company.phone}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      <Tabs defaultValue="about" className="w-full">
        <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
          <TabsTrigger value="about" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-6 py-3">
            About
          </TabsTrigger>
          <TabsTrigger value="jobs" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-6 py-3">
            Open Jobs ({company.jobCount || 0})
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="about" className="py-6 space-y-8">
          {company.description ? (
            <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground whitespace-pre-wrap">
              {company.description}
            </div>
          ) : (
            <p className="text-muted-foreground italic">No description provided.</p>
          )}

          {company.services && (
            <div>
              <h3 className="text-lg font-semibold mb-3">Products & Services</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{company.services}</p>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="jobs" className="py-6">
          <div className="text-center py-12 border rounded-lg bg-muted/20">
            <Building2 className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-lg font-medium">Jobs coming soon</h3>
            <p className="text-sm text-muted-foreground mt-1">This organization hasn't posted any jobs yet.</p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/jobs">Browse all jobs</Link>
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
