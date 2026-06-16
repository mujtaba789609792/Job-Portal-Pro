import { Link, useParams } from "wouter";
import { useGetEvent, useRegisterForEvent, getGetEventQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Clock, MapPin, Users, Mic, ChevronLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EventDetail() {
  const { id } = useParams();
  const eventId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: event, isLoading } = useGetEvent(eventId, { 
    query: { enabled: !!eventId, queryKey: getGetEventQueryKey(eventId) } 
  });

  const registerMutation = useRegisterForEvent();

  const handleRegister = () => {
    if (!user) {
      toast({ title: "Authentication required", description: "Please log in to register.", variant: "destructive" });
      return;
    }

    registerMutation.mutate(
      { data: { eventId, userId: user.id } },
      {
        onSuccess: () => {
          toast({ title: "Registration successful", description: "You are now registered for this event." });
        },
        onError: (err: any) => {
          toast({ title: "Registration failed", description: err.message || "Something went wrong.", variant: "destructive" });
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

  if (!event) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold">Event not found</h2>
        <Button asChild className="mt-4" variant="outline"><Link href="/events">Back to Events</Link></Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Button asChild variant="ghost" size="sm" className="pl-0">
        <Link href="/events"><ChevronLeft className="mr-2 h-4 w-4" /> Back to Events</Link>
      </Button>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-3xl font-bold">{event.title}</CardTitle>
                  <CardDescription className="text-lg mt-2 font-medium text-primary capitalize flex items-center gap-2">
                    {event.type.replace("-", " ")}
                  </CardDescription>
                </div>
                <Badge variant={event.status === 'upcoming' ? 'default' : 'secondary'} className={event.status === 'upcoming' ? 'bg-green-500/10 text-green-700 hover:bg-green-500/20' : ''}>
                  {event.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                <div className="space-y-1">
                  <div className="text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3"/> Date</div>
                  <div className="font-medium">{new Date(event.date).toLocaleDateString()}</div>
                </div>
                {event.time && (
                  <div className="space-y-1">
                    <div className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3"/> Time</div>
                    <div className="font-medium">{event.time}</div>
                  </div>
                )}
                <div className="space-y-1">
                  <div className="text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3"/> Location</div>
                  <div className="font-medium">{event.location || "TBA"}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-muted-foreground flex items-center gap-1"><Users className="h-3 w-3"/> Attendees</div>
                  <div className="font-medium">
                    {event.attendeeCount || 0} {event.maxAttendees ? `/ ${event.maxAttendees}` : ""}
                  </div>
                </div>
              </div>

              <Separator className="my-6" />

              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2">About this event</h3>
                  <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground whitespace-pre-wrap">
                    {event.description || "No description provided."}
                  </div>
                </div>

                {event.speakers && (
                  <div>
                    <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><Mic className="h-4 w-4"/> Speakers</h3>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{event.speakers}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="w-full md:w-80 space-y-6">
          <Card>
            <CardContent className="p-6">
              <Button 
                className="w-full h-12 text-lg font-semibold" 
                onClick={handleRegister}
                disabled={event.status !== "upcoming" || registerMutation.isPending || (!!event.maxAttendees && (event.attendeeCount || 0) >= event.maxAttendees)}
              >
                {registerMutation.isPending ? "Registering..." : 
                 event.status !== "upcoming" ? "Registration Closed" : 
                 (!!event.maxAttendees && (event.attendeeCount || 0) >= event.maxAttendees) ? "Event Full" : 
                 "Register Now"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
