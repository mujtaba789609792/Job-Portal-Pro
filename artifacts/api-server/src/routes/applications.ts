import { Router } from "express";
import { db } from "@workspace/db";
import { applicationsTable, jobsTable, usersTable, companiesTable, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateApplicationBody, UpdateApplicationStatusBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { count } from "drizzle-orm";

const router = Router();

router.post("/applications", requireAuth, async (req, res) => {
  const parsed = CreateApplicationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, parsed.data.jobId)).limit(1);
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }

  const existing = await db.select().from(applicationsTable)
    .where(eq(applicationsTable.jobId, parsed.data.jobId))
    .limit(100);
  const alreadyApplied = existing.some(a => a.applicantId === req.user!.userId);
  if (alreadyApplied) { res.status(409).json({ error: "Already applied to this job" }); return; }

  const [app] = await db.insert(applicationsTable).values({
    ...parsed.data,
    applicantId: req.user!.userId,
    status: "pending",
  }).returning();

  await db.insert(notificationsTable).values({
    userId: req.user!.userId,
    message: `Your application for "${job.title}" has been submitted.`,
    type: "application_status",
    read: false,
    link: `/jobs/${job.id}`,
  });

  let company = null;
  if (job.companyId) {
    const [c] = await db.select().from(companiesTable).where(eq(companiesTable.id, job.companyId)).limit(1);
    if (c) {
      const [jobCountRow] = await db.select({ count: count() }).from(jobsTable).where(eq(jobsTable.companyId, c.id));
      company = { ...c, jobCount: jobCountRow?.count ?? 0, createdAt: c.createdAt.toISOString() };
    }
  }

  res.status(201).json({
    ...app,
    createdAt: app.createdAt.toISOString(),
    job: { ...job, applicationCount: existing.length + 1, createdAt: job.createdAt.toISOString(), company },
  });
});

router.patch("/applications/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateApplicationStatusBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, id)).limit(1);
  if (!app) { res.status(404).json({ error: "Application not found" }); return; }

  const [updated] = await db.update(applicationsTable).set({ status: parsed.data.status }).where(eq(applicationsTable.id, id)).returning();

  await db.insert(notificationsTable).values({
    userId: app.applicantId,
    message: `Your application status has been updated to: ${parsed.data.status}.`,
    type: "application_status",
    read: false,
  });

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, updated.jobId)).limit(1);
  let company = null;
  if (job?.companyId) {
    const [c] = await db.select().from(companiesTable).where(eq(companiesTable.id, job.companyId)).limit(1);
    if (c) {
      const [jobCountRow] = await db.select({ count: count() }).from(jobsTable).where(eq(jobsTable.companyId, c.id));
      company = { ...c, jobCount: jobCountRow?.count ?? 0, createdAt: c.createdAt.toISOString() };
    }
  }
  const [applicant] = await db.select().from(usersTable).where(eq(usersTable.id, updated.applicantId)).limit(1);
  const { passwordHash: _, ...safeApplicant } = applicant ?? { passwordHash: "" };

  res.json({
    ...updated,
    createdAt: updated.createdAt.toISOString(),
    job: job ? { ...job, applicationCount: 0, createdAt: job.createdAt.toISOString(), company } : null,
    applicant: applicant ? { ...safeApplicant, createdAt: (safeApplicant as any).createdAt?.toISOString?.() ?? "" } : null,
  });
});

export default router;
