import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, applicationsTable, jobsTable, companiesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateUserBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function safeUser(user: typeof usersTable.$inferSelect) {
  const { passwordHash: _, ...rest } = user;
  return { ...rest, createdAt: rest.createdAt.toISOString() };
}

router.get("/users/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(safeUser(user));
});

router.patch("/users/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (req.user!.userId !== id && req.user!.role !== "admin") {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [updated] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "User not found" }); return; }
  res.json(safeUser(updated));
});

router.get("/users/:id/applications", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const apps = await db.select().from(applicationsTable).where(eq(applicationsTable.applicantId, id));

  const enriched = await Promise.all(apps.map(async (app) => {
    const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, app.jobId)).limit(1);
    let company = null;
    if (job?.companyId) {
      const [c] = await db.select().from(companiesTable).where(eq(companiesTable.id, job.companyId)).limit(1);
      company = c ? { ...c, createdAt: c.createdAt.toISOString() } : null;
    }
    return {
      ...app,
      createdAt: app.createdAt.toISOString(),
      job: job ? { ...job, applicationCount: 0, createdAt: job.createdAt.toISOString(), company } : null,
    };
  }));

  res.json(enriched);
});

export default router;
