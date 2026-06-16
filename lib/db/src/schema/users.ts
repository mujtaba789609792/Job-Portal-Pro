import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("student"),
  avatar: text("avatar"),
  location: text("location"),
  phone: text("phone"),
  summary: text("summary"),
  github: text("github"),
  linkedin: text("linkedin"),
  instagram: text("instagram"),
  website: text("website"),
  skills: text("skills"),
  university: text("university"),
  degree: text("degree"),
  graduationYear: integer("graduation_year"),
  experience: text("experience"),
  companyId: integer("company_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
