import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: text("full_name").notNull(),
  whatsappNumber: text("whatsapp_number").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("member"),
  isOwner: boolean("is_owner").notNull().default(false),
  status: text("status").notNull().default("pending"),
  hasSubmittedTask: boolean("has_submitted_task").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type PdfSection = {
  heading: string;
  files: string[];
};

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull(),
  fullName: text("full_name").notNull(),
  whatsappNumber: text("whatsapp_number").notNull(),
  gmail: text("gmail").notNull(),
  note: text("note"),
  pdfSections: jsonb("pdf_sections").$type<PdfSection[]>().notNull().default(sql`'[]'::jsonb`),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const appSettings = pgTable("app_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  noteFeatureEnabled: boolean("note_feature_enabled").notNull().default(true),
  taskSubmissionEnabled: boolean("task_submission_enabled").notNull().default(true),
});

export const insertUserSchema = createInsertSchema(users).pick({
  fullName: true,
  whatsappNumber: true,
  email: true,
  password: true,
}).extend({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  whatsappNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid WhatsApp number"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const pdfSectionSchema = z.object({
  heading: z.string().min(1, "Heading is required"),
  files: z.array(z.string()).default([]),
});

export const insertTaskSchema = createInsertSchema(tasks).pick({
  fullName: true,
  whatsappNumber: true,
  gmail: true,
  note: true,
}).extend({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  whatsappNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Please enter a valid WhatsApp number"),
  gmail: z.string().email("Please enter a valid Gmail address"),
  note: z.string().optional(),
  pdfSections: z.array(pdfSectionSchema).optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginUser = z.infer<typeof loginSchema>;
export type User = typeof users.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;
export type AppSettings = typeof appSettings.$inferSelect;
