import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const schoolsTable = pgTable("schools", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  goal: integer("goal").notNull().default(100),
  adminPassword: text("admin_password").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type School = typeof schoolsTable.$inferSelect;
