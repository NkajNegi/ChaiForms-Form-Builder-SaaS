/// <reference path="../../bcryptjs.d.ts" />
import { z, zodUndefinedModel } from "../../schema";
import { userService } from "../../services";
import { getAuthenticationMethodOutputSchema } from "@repo/services/user/model";
import { publicProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { db, eq } from "@repo/database";
import { usersTable, sessionsTable } from "@repo/database/schema";

const TAGS = ["Authentication"];
const getPath = generatePath("/authentication");

export const authRouter = router({
  getSupportedAuthenticationProviders: publicProcedure
    .meta({ openapi: { method: "GET", path: getPath("/supported-providers"), tags: TAGS } })
    .input(zodUndefinedModel)
    .output(z.readonly(z.array(getAuthenticationMethodOutputSchema)))
    .query(async () => {
      const supportedMethods = await userService.getAuthenticationMethods();
      return supportedMethods;
    }),

  register: publicProcedure
    .meta({ openapi: { method: "POST", path: getPath("/register"), tags: TAGS } })
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(6),
        fullName: z.string().min(2),
      })
    )
    .output(z.any())
    .mutation(async ({ input }) => {
      const { email, password, fullName } = input;
      // Check if user already exists
      const existingUser = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.email, email.toLowerCase().trim()))
        .limit(1);
      if (existingUser.length > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "A user with this email already exists.",
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const [newUser] = await db
        .insert(usersTable)
        .values({
          email: email.toLowerCase().trim(),
          passwordHash,
          fullName,
          role: "user",
        })
        .returning();

      if (!newUser) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create user.",
        });
      }

      return {
        success: true,
        message: "User registered successfully.",
        user: {
          id: newUser.id,
          email: newUser.email,
          fullName: newUser.fullName,
          role: newUser.role,
        },
      };
    }),

  login: publicProcedure
    .meta({ openapi: { method: "POST", path: getPath("/login"), tags: TAGS } })
    .input(
      z.object({
        email: z.string().email(),
        password: z.string(),
      })
    )
    .output(z.any())
    .mutation(async ({ input, ctx }) => {
      const { email, password } = input;

      const userResult = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.email, email.toLowerCase().trim()))
        .limit(1);

      if (userResult.length === 0) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid email or password.",
        });
      }

      const user = userResult[0];
      if (!user) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid email or password.",
        });
      }

      if (!user.passwordHash) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "OAuth account. Please sign in with Google.",
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordValid) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid email or password.",
        });
      }

      // Create session
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiration

      await db.insert(sessionsTable).values({
        token,
        userId: user.id,
        expiresAt,
      });

      // Set cookie in response if response object is available
      if (ctx.res) {
        ctx.res.cookie("auth_token", token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production" || ctx.req.headers["x-forwarded-proto"] === "https",
          sameSite: "lax",
          maxAge: 30 * 24 * 60 * 60 * 1000,
          path: "/",
        });
      }

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      };
    }),

  logout: publicProcedure
    .meta({ openapi: { method: "POST", path: getPath("/logout"), tags: TAGS } })
    .input(zodUndefinedModel)
    .output(z.any())
    .mutation(async ({ ctx }) => {
      // Parse token from cookies
      const cookieHeader = ctx.req?.headers.cookie;
      const cookies: Record<string, string> = {};
      if (cookieHeader) {
        cookieHeader.split(";").forEach((pair) => {
          const [key, ...val] = pair.split("=");
          if (key) cookies[key.trim()] = decodeURIComponent((val.join("=") || "").trim());
        });
      }

      const token = cookies["auth_token"];
      if (token) {
        // Delete session from DB
        await db.delete(sessionsTable).where(eq(sessionsTable.token, token)).catch(() => {});
      }

      // Clear cookie
      if (ctx.res) {
        ctx.res.cookie("auth_token", "", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production" || ctx.req.headers["x-forwarded-proto"] === "https",
          sameSite: "lax",
          expires: new Date(0),
          path: "/",
        });
      }

      return {
        success: true,
      };
    }),

  me: publicProcedure
    .meta({ openapi: { method: "GET", path: getPath("/me"), tags: TAGS } })
    .input(zodUndefinedModel)
    .output(z.any())
    .query(async ({ ctx }) => {
      const cookieHeader = ctx.req?.headers.cookie;
      const cookies: Record<string, string> = {};
      if (cookieHeader) {
        cookieHeader.split(";").forEach((pair) => {
          const [key, ...val] = pair.split("=");
          if (key) cookies[key.trim()] = decodeURIComponent((val.join("=") || "").trim());
        });
      }

      const token = cookies["auth_token"];
      if (!token) {
        return { user: null };
      }

      const sessionResult = await db
        .select({
          user: usersTable,
          session: sessionsTable,
        })
        .from(sessionsTable)
        .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
        .where(eq(sessionsTable.token, token))
        .limit(1);

      const result = sessionResult[0];
      if (!result || result.session.expiresAt < new Date()) {
        return { user: null };
      }

      const { user } = result;
      return {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      };
    }),
});
