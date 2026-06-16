import { Router } from "express";
import { db } from "@workspace/db";
import { eventsTable, eventRegistrationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateEventBody, ListEventsQueryParams, RegisterForEventBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { count } from "drizzle-orm";

const router = Router();

async function enrichEvent(event: typeof eventsTable.$inferSelect) {
  const [attendeeRow] = await db.select({ count: count() }).from(eventRegistrationsTable).where(eq(eventRegistrationsTable.eventId, event.id));
  return { ...event, attendeeCount: Number(attendeeRow?.count ?? 0), createdAt: event.createdAt.toISOString() };
}

router.get("/events", async (req, res) => {
  const params = ListEventsQueryParams.safeParse(req.query);
  const { type } = params.success ? params.data : ({} as any);

  const conditions: any[] = [];
  if (type) conditions.push(eq(eventsTable.type, type));

  const events = conditions.length
    ? await db.select().from(eventsTable).where(and(...conditions))
    : await db.select().from(eventsTable);

  const enriched = await Promise.all(events.map(enrichEvent));
  res.json(enriched);
});

router.post("/events", requireAuth, async (req, res) => {
  const parsed = CreateEventBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [event] = await db.insert(eventsTable).values({ ...parsed.data, organizerId: req.user!.userId, status: "upcoming" }).returning();
  res.status(201).json(await enrichEvent(event));
});

router.get("/events/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [event] = await db.select().from(eventsTable).where(eq(eventsTable.id, id)).limit(1);
  if (!event) { res.status(404).json({ error: "Event not found" }); return; }
  res.json(await enrichEvent(event));
});

router.post("/events/:id/register", requireAuth, async (req, res) => {
  const eventId = Number(req.params.id);
  const parsed = RegisterForEventBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [event] = await db.select().from(eventsTable).where(eq(eventsTable.id, eventId)).limit(1);
  if (!event) { res.status(404).json({ error: "Event not found" }); return; }

  const existing = await db.select().from(eventRegistrationsTable)
    .where(and(eq(eventRegistrationsTable.eventId, eventId), eq(eventRegistrationsTable.userId, req.user!.userId)))
    .limit(1);
  if (existing.length > 0) { res.status(409).json({ error: "Already registered" }); return; }

  const [reg] = await db.insert(eventRegistrationsTable).values({ eventId, userId: req.user!.userId }).returning();
  res.status(201).json({ ...reg, createdAt: reg.createdAt.toISOString() });
});

export default router;
