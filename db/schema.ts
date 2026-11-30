import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const regionMetrics = sqliteTable("region_metrics", {
  region: text("region").primaryKey(),
  stores: integer("stores").notNull(),
  assigned: integer("assigned").notNull(),
  completed: integer("completed").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const quarterMetrics = sqliteTable("quarter_metrics", {
  quarter: text("quarter").notNull(),
  region: text("region").notNull(),
  assigned: integer("assigned"),
  meeting1: integer("meeting_1"),
  meeting2: integer("meeting_2"),
  lessonSessions: integer("lesson_sessions"),
  teachingStores: integer("teaching_stores"),
  updatedAt: text("updated_at").notNull(),
}, table => [primaryKey({ columns: [table.quarter, table.region] })]);
