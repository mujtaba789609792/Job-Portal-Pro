import { db } from "@workspace/db";
import { jobsTable, companiesTable, applicationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { count } from "drizzle-orm";

export async function enrichJobForAdmin(job: typeof jobsTable.$inferSelect) {
  let company = null;
  if (job.companyId) {
    const [c] = await db.select().from(companiesTable).where(eq(companiesTable.id, job.companyId)).limit(1);
    if (c) {
      const [jobCountRow] = await db.select({ count: count() }).from(jobsTable).where(eq(jobsTable.companyId, c.id));
      company = { ...c, jobCount: Number(jobCountRow?.count ?? 0), createdAt: c.createdAt.toISOString() };
    }
  }
  const [appCountRow] = await db.select({ count: count() }).from(applicationsTable).where(eq(applicationsTable.jobId, job.id));
  return { ...job, applicationCount: Number(appCountRow?.count ?? 0), createdAt: job.createdAt.toISOString(), company };
}
