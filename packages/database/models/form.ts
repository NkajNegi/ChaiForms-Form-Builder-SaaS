import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  boolean,
  text,
  jsonb,
  integer,
} from "drizzle-orm/pg-core";
import { usersTable } from "./user";

export const formsTable = pgTable("forms", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => usersTable.id)
    .notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  visibility: varchar("visibility", {
    enum: ["public", "unlisted", "private"],
  })
    .notNull()
    .default("private"),
  isPublished: boolean("is_published").notNull().default(false),
  theme: varchar("theme", { length: 50 }).notNull().default("slate"),
  password: varchar("password", { length: 255 }),
  expiresAt: timestamp("expires_at"),
  responseLimit: integer("response_limit"),
  conditionalRules: jsonb("conditional_rules").notNull().default([]),
  isArchived: boolean("is_archived").notNull().default(false),
  fields: jsonb("fields").notNull().default([]),
  webhookUrl: text("webhook_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type SelectForm = typeof formsTable.$inferSelect;
export type InsertForm = typeof formsTable.$inferInsert;
