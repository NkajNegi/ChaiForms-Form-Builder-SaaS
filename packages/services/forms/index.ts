import { db } from "@repo/database";
import { formsTable, responsesTable, usersTable } from "@repo/database/schema";
import { eq, and, desc, count } from "drizzle-orm";
import {
  CreateFormSchema,
  UpdateFormSchema,
  SubmitResponseSchema,
  FormField,
} from "./schema";
import { z } from "zod";
import EmailService from "../email";

class FormService {
  private emailService: EmailService;

  constructor(emailService: EmailService) {
    this.emailService = emailService;
  }
  public async createForm(userId: string, data: z.infer<typeof CreateFormSchema>) {
    const slug = `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${Math.random().toString(36).substring(2, 8)}`;
    
    let fields: FormField[] = [];
    let description = data.description || "";
    
    if (data.templateId === "contact_us") {
      description = description || "Get in touch with us. Fill out this form and we'll get back to you shortly.";
      fields = [
        { id: "name", type: "text", label: "Full Name", required: true },
        { id: "email", type: "email", label: "Email Address", required: true },
        { id: "message", type: "long_text", label: "Message", required: true },
      ];
    } else if (data.templateId === "rsvp") {
      description = description || "RSVP for our upcoming event.";
      fields = [
        { id: "name", type: "text", label: "Full Name", required: true },
        { 
          id: "attendance", 
          type: "select", 
          label: "Will you attend?", 
          required: true,
          options: [
            { label: "Yes, I will attend", value: "yes" },
            { label: "No, I cannot attend", value: "no" }
          ]
        },
        { id: "dietary", type: "long_text", label: "Dietary Restrictions / Special Requests", required: false },
      ];
    } else if (data.templateId === "feedback") {
      description = description || "Tell us what you think. Your feedback helps us improve.";
      fields = [
        { id: "rating", type: "rating", label: "Overall Satisfaction", required: true },
        { id: "liked", type: "long_text", label: "What did you like most?", required: false },
        { id: "improvements", type: "long_text", label: "Suggestions for improvement", required: false },
      ];
    } else if (data.templateId === "multi_page_survey") {
      description = description || "A comprehensive multi-page survey demonstration.";
      fields = [
        { id: "name", type: "text", label: "What is your name?", required: true },
        { id: "email", type: "email", label: "Email Address", required: true },
        { id: "pb1", type: "page_break", label: "Page Break", required: false },
        { id: "rating", type: "rating", label: "How would you rate our platform?", required: true },
        { id: "comments", type: "long_text", label: "Any additional comments?", required: false },
        { id: "pb2", type: "page_break", label: "Page Break", required: false },
        { id: "sig", type: "signature", label: "Signature Confirmation", required: true },
      ];
    }

    const [form] = await db
      .insert(formsTable)
      .values({
        userId,
        title: data.title,
        description,
        slug,
        visibility: "private",
        isPublished: false,
        fields,
      })
      .returning();
    return form;
  }

  public async updateForm(formId: string, userId: string, data: z.infer<typeof UpdateFormSchema>) {
    if (data.slug) {
      const [existingWithSlug] = await db
        .select()
        .from(formsTable)
        .where(eq(formsTable.slug, data.slug));
      if (existingWithSlug && existingWithSlug.id !== formId) {
        throw new Error("This custom link is already taken. Please choose another one.");
      }
    }

    const [form] = await db
      .update(formsTable)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(formsTable.id, formId), eq(formsTable.userId, userId)))
      .returning();
    return form;
  }

  public async getFormById(formId: string, userId: string) {
    const [form] = await db
      .select()
      .from(formsTable)
      .where(and(eq(formsTable.id, formId), eq(formsTable.userId, userId)));
    return form;
  }

  public async getFormBySlug(slug: string, password?: string) {
    const [form] = await db
      .select()
      .from(formsTable)
      .where(and(
        eq(formsTable.slug, slug),
        eq(formsTable.isPublished, true),
        eq(formsTable.isArchived, false)
      ));
    
    if (!form) return null;
    if (form.visibility === "private") return null; // Unlisted and Public are allowed if published
    
    // Check password protection
    if (form.password) {
      if (!password || form.password !== password) {
        return {
          id: form.id,
          title: form.title,
          slug: form.slug,
          visibility: form.visibility,
          isPublished: form.isPublished,
          theme: form.theme,
          isPasswordProtected: true,
          fields: [],
          description: "This form is password protected.",
        } as any;
      }
    }

    // Check expiry
    const isExpired = form.expiresAt ? new Date() > new Date(form.expiresAt) : false;
    
    // Check response limit
    let isLimitReached = false;
    if (form.responseLimit !== null && form.responseLimit !== undefined) {
      const [countResult] = await db
        .select({ count: count(responsesTable.id) })
        .from(responsesTable)
        .where(eq(responsesTable.formId, form.id));
      const countVal = countResult?.count ? Number(countResult.count) : 0;
      if (countVal >= form.responseLimit) {
        isLimitReached = true;
      }
    }

    return {
      ...form,
      isExpired,
      isLimitReached,
      isPasswordProtected: false,
    };
  }

  public async listFormsByUser(userId: string) {
    return await db
      .select()
      .from(formsTable)
      .where(and(eq(formsTable.userId, userId), eq(formsTable.isArchived, false)))
      .orderBy(desc(formsTable.createdAt));
  }

  public async listPublicForms() {
    return await db
      .select()
      .from(formsTable)
      .where(and(
        eq(formsTable.visibility, "public"),
        eq(formsTable.isPublished, true),
        eq(formsTable.isArchived, false)
      ))
      .orderBy(desc(formsTable.createdAt));
  }

  public async cloneForm(formId: string, userId: string) {
    const [existing] = await db
      .select()
      .from(formsTable)
      .where(and(eq(formsTable.id, formId), eq(formsTable.userId, userId)));

    if (!existing) throw new Error("Form not found");

    const newSlug = `${existing.slug.replace(/-copy-\w+$/, "")}-copy-${Math.random().toString(36).substring(2, 8)}`;
    const [cloned] = await db
      .insert(formsTable)
      .values({
        userId,
        title: `${existing.title} (Copy)`,
        description: existing.description,
        slug: newSlug,
        visibility: "private",
        isPublished: false,
        theme: existing.theme,
        fields: existing.fields,
        conditionalRules: existing.conditionalRules,
        password: existing.password,
        expiresAt: existing.expiresAt,
        responseLimit: existing.responseLimit,
      })
      .returning();

    return cloned;
  }

  public async archiveForm(formId: string, userId: string) {
    const [archived] = await db
      .update(formsTable)
      .set({
        isArchived: true,
        isPublished: false,
        updatedAt: new Date(),
      })
      .where(and(eq(formsTable.id, formId), eq(formsTable.userId, userId)))
      .returning();

    if (!archived) throw new Error("Form not found or unauthorized");
    return archived;
  }

  public async submitResponse(data: z.infer<typeof SubmitResponseSchema>) {
    const [form] = await db
      .select()
      .from(formsTable)
      .where(and(
        eq(formsTable.id, data.formId),
        eq(formsTable.isPublished, true),
        eq(formsTable.isArchived, false)
      ));

    if (!form) throw new Error("Form not found or not published");

    // Check password protection
    if (form.password) {
      if (!data.password || form.password !== data.password) {
        throw new Error("Invalid password. Access denied.");
      }
    }

    // Check expiry
    if (form.expiresAt && new Date() > new Date(form.expiresAt)) {
      throw new Error("This form has expired and is no longer accepting submissions.");
    }

    // Check response limit
    if (form.responseLimit !== null && form.responseLimit !== undefined) {
      const [countResult] = await db
        .select({ count: count(responsesTable.id) })
        .from(responsesTable)
        .where(eq(responsesTable.formId, form.id));
      const countVal = countResult?.count ? Number(countResult.count) : 0;
      if (countVal >= form.responseLimit) {
        throw new Error("This form has reached its response limit and is no longer accepting submissions.");
      }
    }

    // Validate answers against form fields
    const fields = form.fields as FormField[];
    const dynamicSchema = this.generateDynamicSchema(fields);
    const validatedAnswers = dynamicSchema.parse(data.answers);

    const [response] = await db
      .insert(responsesTable)
      .values({
        formId: data.formId,
        answers: validatedAnswers,
      })
      .returning();
    
    // Trigger async email dispatch
    this.sendNotificationEmails(form, validatedAnswers).catch((err) => {
      console.error("Failed to send notification emails:", err);
    });

    // Trigger webhook dispatch if configured
    if (form.webhookUrl) {
      this.sendWebhookPayload(form.webhookUrl, form, response).catch((err) => {
        console.error("Failed to dispatch webhook:", err);
      });
    }

    return response;
  }

  public async getResponses(formId: string, userId: string) {
    // Verify ownership
    const [form] = await db
      .select()
      .from(formsTable)
      .where(and(eq(formsTable.id, formId), eq(formsTable.userId, userId)));
    
    if (!form) throw new Error("Unauthorized or form not found");

    return await db
      .select()
      .from(responsesTable)
      .where(eq(responsesTable.formId, formId))
      .orderBy(desc(responsesTable.submittedAt));
  }

  private generateDynamicSchema(fields: FormField[]) {
    const schemaObject: Record<string, z.ZodTypeAny> = {};

    fields.forEach((field) => {
      let fieldSchema: z.ZodTypeAny;
      const validations = field.validations || {};
      const customMsg = validations.customErrorMsg;

      switch (field.type) {
        case "page_break": {
          fieldSchema = z.any().optional().nullable();
          break;
        }
        case "signature": {
          let s = z.string({ message: customMsg || `${field.label} must be a valid signature` });
          if (field.required) {
            s = s.min(1, customMsg || `${field.label} is required`);
          }
          fieldSchema = s;
          break;
        }
        case "email": {
          let s = z.string().email(customMsg || `${field.label} must be a valid email`);
          if (validations.min !== undefined && validations.min !== null) {
            s = s.min(validations.min, customMsg || `${field.label} must be at least ${validations.min} characters`);
          }
          if (validations.max !== undefined && validations.max !== null) {
            s = s.max(validations.max, customMsg || `${field.label} must be at most ${validations.max} characters`);
          }
          if (validations.pattern) {
            s = s.regex(new RegExp(validations.pattern), customMsg || `${field.label} format is invalid`);
          }
          fieldSchema = s;
          break;
        }
        case "long_text":
        case "select":
        case "date": {
          let s = z.string({ message: customMsg || `${field.label} must be a string` });
          if (validations.min !== undefined && validations.min !== null) {
            s = s.min(validations.min, customMsg || `${field.label} must be at least ${validations.min} characters`);
          }
          if (validations.max !== undefined && validations.max !== null) {
            s = s.max(validations.max, customMsg || `${field.label} must be at most ${validations.max} characters`);
          }
          if (validations.pattern) {
            s = s.regex(new RegExp(validations.pattern), customMsg || `${field.label} format is invalid`);
          }
          fieldSchema = s;
          break;
        }
        case "multi_select": {
          let a = z.array(z.string(), { message: customMsg || `${field.label} must be an array` });
          if (field.required) {
            a = a.min(1, customMsg || `${field.label} requires at least one selection`);
          }
          fieldSchema = a;
          break;
        }
        case "number":
        case "rating": {
          let n = z.number({ message: customMsg || `${field.label} must be a number` });
          if (validations.min !== undefined && validations.min !== null) {
            n = n.min(validations.min, customMsg || `${field.label} must be at least ${validations.min}`);
          }
          if (validations.max !== undefined && validations.max !== null) {
            n = n.max(validations.max, customMsg || `${field.label} must be at most ${validations.max}`);
          }
          fieldSchema = z.preprocess((val) => {
            if (typeof val === "string" && val !== "") return Number(val);
            return val;
          }, n);
          break;
        }
        case "checkbox": {
          fieldSchema = z.preprocess((val) => {
            if (val === "true" || val === true) return true;
            if (val === "false" || val === false) return false;
            return val;
          }, z.boolean({ message: customMsg || `${field.label} must be a checkbox` }));
          break;
        }
        default: {
          let s = z.string({ message: customMsg || `${field.label} must be a string` });
          if (validations.min !== undefined && validations.min !== null) {
            s = s.min(validations.min, customMsg || `${field.label} must be at least ${validations.min} characters`);
          }
          if (validations.max !== undefined && validations.max !== null) {
            s = s.max(validations.max, customMsg || `${field.label} must be at most ${validations.max} characters`);
          }
          if (validations.pattern) {
            s = s.regex(new RegExp(validations.pattern), customMsg || `${field.label} format is invalid`);
          }
          fieldSchema = s;
          break;
        }
      }

      // Preprocess empty strings to undefined for optional fields
      if (!field.required && (field.type === "text" || field.type === "long_text" || field.type === "email" || field.type === "date" || field.type === "select")) {
        fieldSchema = z.preprocess((val) => (val === "" || val === null ? undefined : val), fieldSchema);
      }

      if (field.required) {
        if (fieldSchema instanceof z.ZodString) {
          fieldSchema = fieldSchema.min(1, customMsg || `${field.label} is required`);
        } else if (fieldSchema instanceof z.ZodArray) {
          fieldSchema = fieldSchema.min(1, customMsg || `${field.label} requires at least one selection`);
        }
      } else {
        fieldSchema = fieldSchema.optional().nullable();
      }

      schemaObject[field.id] = fieldSchema;
    });

    return z.object(schemaObject);
  }

  private async sendNotificationEmails(form: any, answers: Record<string, any>) {
    try {
      // Fetch form creator email
      const [creator] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, form.userId));

      const fields = form.fields as FormField[];
      const emailFields = fields.filter((f) => f.type === "email");
      const respondentEmail = emailFields.map((f) => answers[f.id]).find((email) => !!email);

      const responsesSummaryHtml = fields
        .map((field) => `<li><strong>${field.label}:</strong> ${answers[field.id] ?? "-"}</li>`)
        .join("");

      // Notify creator
      if (creator?.email) {
        await this.emailService.sendEmail({
          to: creator.email,
          subject: `New Submission: ${form.title}`,
          html: `
            <h3>You received a new submission for your form: ${form.title}</h3>
            <p>Here are the response details:</p>
            <ul>${responsesSummaryHtml}</ul>
            <p>View all responses in your dashboard.</p>
          `,
        });
      }

      // Thank respondent
      if (respondentEmail) {
        await this.emailService.sendEmail({
          to: respondentEmail,
          subject: `Response recorded: ${form.title}`,
          html: `
            <h3>Thank you for filling out ${form.title}!</h3>
            <p>Here is a copy of your submission:</p>
            <ul>${responsesSummaryHtml}</ul>
          `,
        });
      }
    } catch (err) {
      console.error("Error in sendNotificationEmails:", err);
    }
  }

  private async sendWebhookPayload(webhookUrl: string, form: any, response: any) {
    try {
      const payload = {
        event: "form.submitted",
        formId: form.id,
        formSlug: form.slug,
        formTitle: form.title,
        responseId: response.id,
        submittedAt: response.submittedAt,
        answers: response.answers,
      };

      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "SassForms-Webhook-Dispatcher/1.0",
        },
        body: JSON.stringify(payload),
      });

      console.log(`Webhook dispatched to ${webhookUrl}. Status: ${res.status}`);
    } catch (err) {
      console.error(`Error dispatching webhook to ${webhookUrl}:`, err);
    }
  }
}

export default FormService;
