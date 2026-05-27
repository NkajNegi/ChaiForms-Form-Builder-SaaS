import { z } from "zod";

export const FieldTypeSchema = z.enum([
  "text",
  "long_text",
  "email",
  "number",
  "select",
  "multi_select",
  "checkbox",
  "rating",
  "date",
  "page_break",
  "signature",
]);

export type FieldType = z.infer<typeof FieldTypeSchema>;

export const SelectOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
});

export const FieldValidationSchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z.string().optional(),
  customErrorMsg: z.string().optional(),
});

export const FormFieldSchema = z.object({
  id: z.string(),
  type: FieldTypeSchema,
  label: z.string(),
  helpText: z.string().optional(),
  required: z.boolean().default(false),
  options: z.array(SelectOptionSchema).optional(), // for select
  validations: FieldValidationSchema.optional(),
});

export type FormField = z.infer<typeof FormFieldSchema>;

export const FormSchemaJSONSchema = z.array(FormFieldSchema);

export const CreateFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  templateId: z.string().optional(),
});

export const UpdateFormSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  slug: z.string().min(3).regex(/^[a-zA-Z0-9-_]+$/, "Slug must only contain alphanumeric characters, hyphens, and underscores").optional(),
  visibility: z.enum(["public", "unlisted", "private"]).optional(),
  isPublished: z.boolean().optional(),
  theme: z.string().optional(),
  fields: FormSchemaJSONSchema.optional(),
  password: z.string().nullable().optional(),
  expiresAt: z.preprocess(
    (val) => (val === "" || val === null ? null : typeof val === "string" ? new Date(val) : val),
    z.date().nullable().optional()
  ),
  responseLimit: z.preprocess(
    (val) => (val === "" || val === null ? null : Number(val)),
    z.number().nullable().optional()
  ),
  conditionalRules: z.array(z.any()).optional(),
  webhookUrl: z.string().url("Must be a valid URL").or(z.literal("")).nullable().optional(),
});

export const SubmitResponseSchema = z.object({
  formId: z.string().uuid(),
  answers: z.record(z.string(), z.any()),
  password: z.string().optional(),
});
