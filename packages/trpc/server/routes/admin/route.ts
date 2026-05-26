import { z } from "zod";
import { adminProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import { db, eq } from "@repo/database";
import { usersTable, formsTable, responsesTable, sessionsTable } from "@repo/database/schema";

const TAGS = ["Admin"];
const getPath = generatePath("/admin");

export const adminRouter = router({
  getPlatformStats: adminProcedure
    .meta({ openapi: { method: "GET", path: getPath("/stats"), tags: TAGS } })
    .input(z.undefined())
    .output(z.any())
    .query(async () => {
      const users = await db.select().from(usersTable);
      const forms = await db.select().from(formsTable);
      const responses = await db.select().from(responsesTable);
      const sessions = await db.select().from(sessionsTable);

      return {
        totalUsers: users.length,
        totalForms: forms.length,
        totalResponses: responses.length,
        activeSessions: sessions.length,
      };
    }),

  listAllUsers: adminProcedure
    .meta({ openapi: { method: "GET", path: getPath("/users"), tags: TAGS } })
    .input(z.undefined())
    .output(z.any())
    .query(async () => {
      const users = await db
        .select({
          id: usersTable.id,
          fullName: usersTable.fullName,
          email: usersTable.email,
          role: usersTable.role,
          createdAt: usersTable.createdAt,
        })
        .from(usersTable);
      return users;
    }),

  listAllForms: adminProcedure
    .meta({ openapi: { method: "GET", path: getPath("/forms"), tags: TAGS } })
    .input(z.undefined())
    .output(z.any())
    .query(async () => {
      const forms = await db
        .select({
          id: formsTable.id,
          title: formsTable.title,
          slug: formsTable.slug,
          visibility: formsTable.visibility,
          isPublished: formsTable.isPublished,
          createdAt: formsTable.createdAt,
          userId: formsTable.userId,
        })
        .from(formsTable);
      return forms;
    }),

  deleteForm: adminProcedure
    .meta({ openapi: { method: "DELETE", path: getPath("/forms/{id}"), tags: TAGS } })
    .input(z.object({ id: z.string().uuid() }))
    .output(z.any())
    .mutation(async ({ input }) => {
      await db.delete(formsTable).where(eq(formsTable.id, input.id));
      return { success: true };
    }),

  updateUserRole: adminProcedure
    .meta({ openapi: { method: "PATCH", path: getPath("/users/{id}/role"), tags: TAGS } })
    .input(z.object({ id: z.string().uuid(), role: z.string() }))
    .output(z.any())
    .mutation(async ({ input }) => {
      await db
        .update(usersTable)
        .set({ role: input.role })
        .where(eq(usersTable.id, input.id));
      return { success: true };
    }),
});
