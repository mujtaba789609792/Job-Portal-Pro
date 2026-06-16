import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const jobsTable = pgTable("jobs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  type: text("type").notNull(),
  location: text("location"),
  minStipend: integer("min_stipend"),
  maxStipend: integer("max_stipend"),
  eligibility: text("eligibility"),
  requiredExperience: text("required_experience"),
  requiredDegree: text("required_degree"),
  status: text("status").notNull().default("pending"),
  companyId: integer("company_id"),
  postedById: integer("posted_by_id").notNull(),
  deadline: text("deadline"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertJobSchema = createInsertSchema(jobsTable).omit({ id: true, createdAt: true });
export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobsTable.$inferSelect;
