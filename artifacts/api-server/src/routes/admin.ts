import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, jobsTable, applicationsTable, eventsTable, companiesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { ApproveJobBody, ListAllUsersQueryParams } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../middlewares/auth";
import { count } from "drizzle-orm";
import { enrichJobForAdmin } from "./jobsHelper";

const router = Router();

router.get("/admin/stats", requireAuth, requireRole("admin"), async (req, res) => {
  const [totalUsersRow, totalJobsRow, totalAppsRow, totalEventsRow, totalCompaniesRow] = await Promise.all([
    db.select({ count: count() }).from(usersTable),
    db.select({ count: count() }).from(jobsTable),
    db.select({ count: count() }).from(applicationsTable),
    db.select({ count: count() }).from(eventsTable),
    db.select({ count: count() }).from(companiesTable),
  ]);

  const usersByRoleRaw = await db.select({ role: usersTable.role, count: count() }).from(usersTable).groupBy(usersTable.role);

  const recentJobs = await db.select().from(jobsTable).orderBy(desc(jobsTable.createdAt)).limit(5);
  const recentApps = await db.select().from(applicationsTable).orderBy(desc(applicationsTable.createdAt)).limit(5);

  const recentActivity = [
    ...recentJobs.map(j => ({ type: "job_posted", description: `New job posted: ${j.title}`, createdAt: j.createdAt.toISOString() })),
    ...recentApps.map(a => ({ type: "application", description: `New application submitted`, createdAt: a.createdAt.toISOString() })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 8);

  res.json({
    totalUsers: Number(totalUsersRow[0]?.count ?? 0),
    totalJobs: Number(totalJobsRow[0]?.count ?? 0),
    totalApplications: Number(totalAppsRow[0]?.count ?? 0),
    totalEvents: Number(totalEventsRow[0]?.count ?? 0),
    totalCompanies: Number(totalCompaniesRow[0]?.count ?? 0),
    usersByRole: usersByRoleRaw.map(r => ({ role: r.role, count: Number(r.count) })),
    recentActivity,
  });
});

router.get("/admin/users", requireAuth, requireRole("admin"), async (req, res) => {
  const params = ListAllUsersQueryParams.safeParse(req.query);
  const { role } = params.success ? params.data : ({} as any);

  const users = role
    ? await db.select().from(usersTable).where(eq(usersTable.role, role))
    : await db.select().from(usersTable);

  res.json(users.map(u => {
    const { passwordHash: _, ...safe } = u;
    return { ...safe, createdAt: safe.createdAt.toISOString() };
  }));
});

router.get("/admin/jobs", requireAuth, requireRole("admin"), async (req, res) => {
  const jobs = await db.select().from(jobsTable).orderBy(desc(jobsTable.createdAt));
  const enriched = await Promise.all(jobs.map(enrichJobForAdmin));
  res.json(enriched);
});

router.patch("/admin/jobs/:id/approve", requireAuth, requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = ApproveJobBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [updated] = await db.update(jobsTable).set({ status: parsed.data.status }).where(eq(jobsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Job not found" }); return; }
  res.json(await enrichJobForAdmin(updated));
});

router.get("/admin/events", requireAuth, requireRole("admin"), async (req, res) => {
  const events = await db.select().from(eventsTable).orderBy(desc(eventsTable.createdAt));
  res.json(events.map(e => ({ ...e, createdAt: e.createdAt.toISOString(), attendeeCount: 0, maxAttendees: e.maxAttendees ?? null })));
});

export default router;
