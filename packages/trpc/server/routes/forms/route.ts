import { z } from "zod";
import { formService } from "../../services";
import {
  CreateFormSchema,
  UpdateFormSchema,
  FormFieldSchema,
} from "@repo/services/forms/schema";
import { publicProcedure, protectedProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";

const TAGS = ["Forms"];
const getPath = generatePath("/forms");

export const formsRouter = router({
  create: protectedProcedure
    .meta({ openapi: { method: "POST", path: getPath("/"), tags: TAGS } })
    .input(CreateFormSchema)
    .output(z.any())
    .mutation(async ({ input, ctx }) => {
      return await formService.createForm(ctx.userId, input);
    }),

  update: protectedProcedure
    .meta({ openapi: { method: "PATCH", path: getPath("/{id}"), tags: TAGS } })
    .input(z.object({ id: z.string().uuid(), data: UpdateFormSchema }))
    .output(z.any())
    .mutation(async ({ input, ctx }) => {
      return await formService.updateForm(input.id, ctx.userId, input.data);
    }),

  listMyForms: protectedProcedure
    .meta({ openapi: { method: "GET", path: getPath("/my"), tags: TAGS } })
    .input(z.void())
    .output(z.any())
    .query(async ({ ctx }) => {
      return await formService.listFormsByUser(ctx.userId);
    }),

  getById: protectedProcedure
    .meta({ openapi: { method: "GET", path: getPath("/{id}"), tags: TAGS } })
    .input(z.object({ id: z.string().uuid() }))
    .output(z.any())
    .query(async ({ input, ctx }) => {
      return await formService.getFormById(input.id, ctx.userId);
    }),

  getBySlug: publicProcedure
    .meta({ openapi: { method: "POST", path: getPath("/slug/{slug}"), tags: TAGS } })
    .input(z.object({ slug: z.string(), password: z.string().optional() }))
    .output(z.any())
    .query(async ({ input }) => {
      return await formService.getFormBySlug(input.slug, input.password);
    }),

  verifyPassword: publicProcedure
    .meta({ openapi: { method: "POST", path: getPath("/slug/{slug}/verify-password"), tags: TAGS } })
    .input(z.object({ slug: z.string(), password: z.string() }))
    .output(z.any())
    .mutation(async ({ input }) => {
      const form = await formService.getFormBySlug(input.slug, input.password);
      if (!form || (form as any).isPasswordProtected) {
        throw new Error("Incorrect password");
      }
      return form;
    }),

  clone: protectedProcedure
    .meta({ openapi: { method: "POST", path: getPath("/{id}/clone"), tags: TAGS } })
    .input(z.object({ id: z.string().uuid() }))
    .output(z.any())
    .mutation(async ({ input, ctx }) => {
      return await formService.cloneForm(input.id, ctx.userId);
    }),

  archive: protectedProcedure
    .meta({ openapi: { method: "POST", path: getPath("/{id}/archive"), tags: TAGS } })
    .input(z.object({ id: z.string().uuid() }))
    .output(z.any())
    .mutation(async ({ input, ctx }) => {
      return await formService.archiveForm(input.id, ctx.userId);
    }),

  listPublic: publicProcedure
    .meta({ openapi: { method: "GET", path: getPath("/explore"), tags: TAGS } })
    .input(z.void())
    .output(z.any())
    .query(async () => {
      return await formService.listPublicForms();
    }),
});
