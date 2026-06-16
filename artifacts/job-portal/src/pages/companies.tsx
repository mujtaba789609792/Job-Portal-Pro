import { useState } from "react";
import { Link } from "wouter";
import { useListCompanies, getListCompaniesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, MapPin, Globe, Briefcase } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Companies() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search);
  };

  const params = {
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(type && type !== "all" && { type }),
  };

  const { data: companies, isLoading } = useListCompanies(params, { 
    query: { queryKey: getListCompaniesQueryKey(params) } 
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Companies & Institutes</h1>
        <p className="text-muted-foreground">Explore top tech employers and educational institutes.</p>
      </div>

      <Card className="p-4">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name, industry..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="Organization Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="company">Tech Company</SelectItem>
              <SelectItem value="university">University</SelectItem>
              <SelectItem value="institute">Training Institute</SelectItem>
            </SelectContent>
          </Select>
          <Button type="submit">Search</Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          Array(6).fill(0).map((_, i) => (
            <Card key={i} className="h-56">
              <CardHeader className="flex flex-row items-center gap-4">
                <Skeleton className="h-12 w-12 rounded-md" />
                <div className="flex-1">
                  <Skeleton className="h-5 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </CardContent>
            </Card>
          ))
        ) : companies && companies.length > 0 ? (
          companies.map((company) => (
            <Card key={company.id} className="hover:border-primary/50 transition-colors flex flex-col">
              <CardHeader className="flex flex-row items-start gap-4 space-y-0">
                <Avatar className="h-12 w-12 rounded-md border">
                  <AvatarImage src={company.logo || ""} alt={company.name} className="object-contain" />
                  <AvatarFallback className="rounded-md bg-muted text-muted-foreground font-semibold">
                    {company.name.substring(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-lg truncate">
                    <Link href={`/companies/${company.id}`} className="hover:underline">
                      {company.name}
                    </Link>
                  </CardTitle>
                  <CardDescription className="truncate mt-1 text-xs capitalize text-primary font-medium">
                    {company.type} {company.industry && `• ${company.industry}`}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                {company.tagline && (
                  <p className="text-sm font-medium text-foreground mb-3 line-clamp-1">"{company.tagline}"</p>
                )}
                <div className="space-y-2 text-sm text-muted-foreground">
                  {company.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5" />
                      <span className="truncate">{company.location}</span>
                    </div>
                  )}
                  {company.website && (
                    <div className="flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5" />
                      <a href={company.website.startsWith('http') ? company.website : `https://${company.website}`} target="_blank" rel="noopener noreferrer" className="truncate hover:text-primary transition-colors">
                        {company.website.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-foreground font-medium pt-2">
                    <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{company.jobCount || 0} active jobs</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-20 text-center border rounded-lg bg-muted/20">
            <h3 className="text-lg font-semibold mb-2">No organizations found</h3>
            <p className="text-muted-foreground">Try adjusting your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
