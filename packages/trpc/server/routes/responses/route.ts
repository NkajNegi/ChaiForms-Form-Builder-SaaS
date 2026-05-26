import { z } from "zod";
import { formService } from "../../services";
import { SubmitResponseSchema } from "@repo/services/forms/schema";
import { publicProcedure, protectedProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import { TRPCError } from "@trpc/server";

const TAGS = ["Responses"];
const getPath = generatePath("/responses");

// Simple in-memory rate limiter
const rateLimitMap = new Map<string, { count: number; lastReset: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_REQUESTS = 5; // 5 submissions per minute

export const responsesRouter = router({
  submit: publicProcedure
    .meta({ openapi: { method: "POST", path: getPath("/submit"), tags: TAGS } })
    .input(SubmitResponseSchema)
    .output(z.any())
    .mutation(async ({ input, ctx }) => {
      const ip = ctx.req.ip || "unknown";
      const now = Date.now();
      const limit = rateLimitMap.get(ip) || { count: 0, lastReset: now };

      if (now - limit.lastReset > RATE_LIMIT_WINDOW) {
        limit.count = 0;
        limit.lastReset = now;
      }

      if (limit.count >= MAX_REQUESTS) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Rate limit exceeded. Please try again later.",
        });
      }

      limit.count++;
      rateLimitMap.set(ip, limit);

      return await formService.submitResponse(input);
    }),

  listByForm: protectedProcedure
    .meta({ openapi: { method: "GET", path: getPath("/form/{formId}"), tags: TAGS } })
    .input(z.object({ formId: z.string().uuid() }))
    .output(z.any())
    .query(async ({ input, ctx }) => {
      return await formService.getResponses(input.formId, ctx.userId);
    }),
});
