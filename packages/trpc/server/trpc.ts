import { initTRPC, TRPCError } from "@trpc/server";
import { OpenApiMeta } from "trpc-to-openapi";

import { createContext } from "./context";

export const tRPCContext = initTRPC
  .meta<OpenApiMeta>()
  .context<typeof createContext>()
  .create({});

export const router = tRPCContext.router;

import { db, eq } from "@repo/database";
import { sessionsTable, usersTable } from "@repo/database/schema";

export const publicProcedure = tRPCContext.procedure;

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const [key, ...valueParts] = pair.split("=");
    const value = valueParts.join("=");
    if (key) {
      cookies[key.trim()] = decodeURIComponent((value || "").trim());
    }
  }
  return cookies;
}

export const protectedProcedure = tRPCContext.procedure.use(async ({ ctx, next }) => {
  const cookieHeader = ctx.req.headers.cookie;
  const cookies = parseCookies(cookieHeader);
  const token = cookies["auth_token"];

  if (!token) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "You must be logged in to access this resource.",
    });
  }

  // Check the session in the database
  const sessionResult = await db
    .select({
      session: sessionsTable,
      user: usersTable,
    })
    .from(sessionsTable)
    .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
    .where(eq(sessionsTable.token, token))
    .limit(1);

  const result = sessionResult[0];
  if (!result) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid session session token.",
    });
  }

  const { session, user } = result;

  if (session.expiresAt < new Date()) {
    // Clean up expired session
    await db.delete(sessionsTable).where(eq(sessionsTable.token, token)).catch(() => {});
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Session has expired. Please log in again.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      userId: user.id,
      user,
      role: user.role,
    },
  });
});

export const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.role !== "admin") {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "You do not have administrative privileges to access this resource.",
    });
  }
  return next();
});

