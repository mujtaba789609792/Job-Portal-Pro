import { Router } from "express";
import { db } from "@workspace/db";
import { companiesTable, jobsTable } from "@workspace/db";
import { eq, ilike, and } from "drizzle-orm";
import { CreateCompanyBody, UpdateCompanyBody, ListCompaniesQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { count } from "drizzle-orm";

const router = Router();

async function enrichCompany(company: typeof companiesTable.$inferSelect) {
  const [jobCountRow] = await db.select({ count: count() }).from(jobsTable).where(eq(jobsTable.companyId, company.id));
  return { ...company, jobCount: Number(jobCountRow?.count ?? 0), createdAt: company.createdAt.toISOString() };
}

router.get("/companies", async (req, res) => {
  const params = ListCompaniesQueryParams.safeParse(req.query);
  const { type, search } = params.success ? params.data : ({} as any);

  const conditions: any[] = [];
  if (type) conditions.push(eq(companiesTable.type, type));
  if (search) conditions.push(ilike(companiesTable.name, `%${search}%`));

  const companies = conditions.length
    ? await db.select().from(companiesTable).where(and(...conditions))
    : await db.select().from(companiesTable);

  const enriched = await Promise.all(companies.map(enrichCompany));
  res.json(enriched);
});

router.post("/companies", requireAuth, async (req, res) => {
  const parsed = CreateCompanyBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [company] = await db.insert(companiesTable).values(parsed.data).returning();
  res.status(201).json(await enrichCompany(company));
});

router.get("/companies/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, id)).limit(1);
  if (!company) { res.status(404).json({ error: "Company not found" }); return; }
  res.json(await enrichCompany(company));
});

router.patch("/companies/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const parsed = UpdateCompanyBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [updated] = await db.update(companiesTable).set(parsed.data).where(eq(companiesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Company not found" }); return; }
  res.json(await enrichCompany(updated));
});

export default router;
