import { Router } from "express";
import { db } from "@workspace/db";
import { jobsTable, companiesTable, applicationsTable } from "@workspace/db";
import { eq, and, gte, lte, ilike, sql, count } from "drizzle-orm";
import { CreateJobBody, UpdateJobBody, ListJobsQueryParams, ListJobApplicantsQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { usersTable } from "@workspace/db";

const router = Router();

async function enrichJob(job: typeof jobsTable.$inferSelect, appCount?: number) {
  let company = null;
  if (job.companyId) {
    const [c] = await db.select().from(companiesTable).where(eq(companiesTable.id, job.companyId)).limit(1);
    if (c) {
      const [jobCountRow] = await db.select({ count: count() }).from(jobsTable).where(eq(jobsTable.companyId, c.id));
      company = { ...c, jobCount: jobCountRow?.count ?? 0, createdAt: c.createdAt.toISOString() };
    }
  }
  const applicationCount = appCount ?? (await db.select({ count: count() }).from(applicationsTable).where(eq(applicationsTable.jobId, job.id)).then(r => r[0]?.count ?? 0));
  return { ...job, applicationCount: Number(applicationCount), createdAt: job.createdAt.toISOString(), company };
}

router.get("/jobs", async (req, res) => {
  const params = ListJobsQueryParams.safeParse(req.query);
  const { type, location, minStipend, maxStipend, search, page = 1, limit = 20 } = params.success ? params.data : ({} as any);

  let query = db.select().from(jobsTable).where(eq(jobsTable.status, "active"));

  const conditions: any[] = [eq(jobsTable.status, "active")];
  if (type) conditions.push(eq(jobsTable.type, type));
  if (location) conditions.push(ilike(jobsTable.location, `%${location}%`));
  if (minStipend) conditions.push(gte(jobsTable.minStipend, Number(minStipend)));
  if (maxStipend) conditions.push(lte(jobsTable.maxStipend, Number(maxStipend)));
  if (search) conditions.push(ilike(jobsTable.title, `%${search}%`));

  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const offset = (pageNum - 1) * limitNum;

  const [jobs, totalRows] = await Promise.all([
    db.select().from(jobsTable).where(and(...conditions)).limit(limitNum).offset(offset),
    db.select({ count: count() }).from(jobsTable).where(and(...conditions)),
  ]);

  const enriched = await Promise.all(jobs.map(j => enrichJob(j)));
  res.json({ jobs: enriched, total: Number(totalRows[0]?.count ?? 0), page: pageNum, limit: limitNum });
});

router.get("/jobs/stats", async (req, res) => {
  const [totalJobsRow, activeJobsRow, totalAppsRow] = await Promise.all([
    db.select({ count: count() }).from(jobsTable),
    db.select({ count: count() }).from(jobsTable).where(eq(jobsTable.status, "active")),
    db.select({ count: count() }).from(applicationsTable),
  ]);

  const byTypeRaw = await db.select({ type: jobsTable.type, count: count() }).from(jobsTable).groupBy(jobsTable.type);
  const topLocationsRaw = await db.select({ location: jobsTable.location, count: count() }).from(jobsTable).where(sql`${jobsTable.location} is not null`).groupBy(jobsTable.location).limit(5);

  res.json({
    totalJobs: Number(totalJobsRow[0]?.count ?? 0),
    activeJobs: Number(activeJobsRow[0]?.count ?? 0),
    totalApplications: Number(totalAppsRow[0]?.count ?? 0),
    byType: byTypeRaw.map(r => ({ type: r.type, count: Number(r.count) })),
    topLocations: topLocationsRaw.map(r => ({ location: r.location ?? "", count: Number(r.count) })),
  });
});

router.get("/jobs/featured", async (req, res) => {
  const jobs = await db.select().from(jobsTable).where(eq(jobsTable.status, "active")).limit(6);
  const enriched = await Promise.all(jobs.map(j => enrichJob(j)));
  res.json(enriched);
});

router.get("/jobs/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, id)).limit(1);
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json(await enrichJob(job));
});

router.post("/jobs", requireAuth, async (req, res) => {
  const parsed = CreateJobBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const status = req.user!.role === "admin" ? "active" : "pending";
  const [job] = await db.insert(jobsTable).values({ ...parsed.data, postedById: req.user!.userId, status }).returning();
  res.status(201).json(await enrichJob(job));
});

router.patch("/jobs/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateJobBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, id)).limit(1);
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  if (job.postedById !== req.user!.userId && req.user!.role !== "admin") {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const [updated] = await db.update(jobsTable).set(parsed.data).where(eq(jobsTable.id, id)).returning();
  res.json(await enrichJob(updated));
});

router.delete("/jobs/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, id)).limit(1);
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  if (job.postedById !== req.user!.userId && req.user!.role !== "admin") {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  await db.delete(jobsTable).where(eq(jobsTable.id, id));
  res.status(204).send();
});

router.get("/jobs/:id/applications", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const params = ListJobApplicantsQueryParams.safeParse(req.query);
  const { experience, location: loc, degree } = params.success ? params.data : ({} as any);

  const apps = await db.select().from(applicationsTable).where(eq(applicationsTable.jobId, id));
  const enriched = await Promise.all(apps.map(async (app) => {
    const [applicant] = await db.select().from(usersTable).where(eq(usersTable.id, app.applicantId)).limit(1);
    if (!applicant) return null;
    if (experience && applicant.experience !== experience) return null;
    if (loc && !applicant.location?.toLowerCase().includes(loc.toLowerCase())) return null;
    if (degree && applicant.degree !== degree) return null;
    const { passwordHash: _, ...safeApplicant } = applicant;
    return {
      ...app,
      createdAt: app.createdAt.toISOString(),
      applicant: { ...safeApplicant, createdAt: safeApplicant.createdAt.toISOString() },
    };
  }));

  res.json(enriched.filter(Boolean));
});

export default router;
