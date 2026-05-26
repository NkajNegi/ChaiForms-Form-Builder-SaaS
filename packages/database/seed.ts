import { db, eq } from "./index";
import { usersTable, formsTable, responsesTable } from "./schema";
import bcrypt from "bcryptjs";

async function main() {
  console.log("Seeding started...");

  // 1. Create a demo user
  const demoUserId = "00000000-0000-0000-0000-000000000000";
  const demoPasswordHash = await bcrypt.hash("demo123", 10);
  await db.insert(usersTable).values({
    id: demoUserId,
    fullName: "Demo User",
    email: "demo@example.com",
    emailVerified: true,
    passwordHash: demoPasswordHash,
    role: "user",
  }).onConflictDoUpdate({
    target: usersTable.email,
    set: {
      passwordHash: demoPasswordHash,
      role: "user",
    }
  });

  // 2. Create an admin user
  const adminUserId = "11111111-1111-1111-1111-111111111111";
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  await db.insert(usersTable).values({
    id: adminUserId,
    fullName: "System Admin",
    email: "admin@example.com",
    emailVerified: true,
    passwordHash: adminPasswordHash,
    role: "admin",
  }).onConflictDoUpdate({
    target: usersTable.email,
    set: {
      passwordHash: adminPasswordHash,
      role: "admin",
    }
  });

  console.log("Users seeded.");

  // 3. Create 3 themed sample forms
  const forms = [
    {
      userId: demoUserId,
      title: "Customer Satisfaction Survey 2026",
      description: "We value your input! Help us shape the future of our product.",
      slug: "customer-survey-2026",
      visibility: "public",
      isPublished: true,
      fields: [
        { id: "q1", type: "text", label: "What is your name?", required: true },
        { id: "q2", type: "email", label: "Email Address", required: true },
        { id: "q3", type: "rating", label: "Overall Satisfaction", required: true },
        { id: "q4", type: "long_text", label: "What can we improve?", required: false },
      ],
    },
    {
      userId: demoUserId,
      title: "Annual Tech Conference Registration",
      description: "Secure your spot for the biggest tech event of the year.",
      slug: "tech-conf-reg",
      visibility: "unlisted",
      isPublished: true,
      fields: [
        { id: "c1", type: "text", label: "Attendee Name", required: true },
        { id: "c2", type: "select", label: "Ticket Type", required: true, options: [
          { label: "Standard", value: "standard" },
          { label: "VIP", value: "vip" },
          { label: "Student", value: "student" }
        ]},
        { id: "c3", type: "multi_select", label: "Interests", required: false, options: [
          { label: "Frontend", value: "frontend" },
          { label: "Backend", value: "backend" },
          { label: "AI/ML", value: "ai" },
          { label: "DevOps", value: "devops" }
        ]},
        { id: "c4", type: "date", label: "Preferred Date", required: true },
      ],
    },
    {
      userId: demoUserId,
      title: "Employee Wellness Check-in",
      description: "How are you feeling this week? Your responses are confidential.",
      slug: "wellness-checkin",
      visibility: "public",
      isPublished: true,
      fields: [
        { id: "w1", type: "number", label: "Hours of sleep last night", required: true },
        { id: "w2", type: "rating", label: "Energy Level", required: true },
        { id: "w3", type: "checkbox", label: "I am feeling stressed", required: false },
        { id: "w4", type: "long_text", label: "Anything you'd like to share?", required: false },
      ],
    },
  ];

  for (const formData of forms) {
    const [form] = await db.insert(formsTable).values(formData as any).onConflictDoUpdate({
      target: formsTable.slug,
      set: formData as any,
    }).returning();
    
    console.log(`Seeded form: ${form.title}`);

    // Clean existing responses for this form first to avoid duplicate seeds stacking
    await db.delete(responsesTable).where(eq(responsesTable.formId, form.id));

    // 4. Add sample responses
    if (form.slug === "customer-survey-2026") {
      await db.insert(responsesTable).values([
        { formId: form.id, answers: { q1: "Alice", q2: "alice@example.com", q3: 5, q4: "Excellent support!" } },
        { formId: form.id, answers: { q1: "Bob", q2: "bob@example.com", q3: 4 } },
        { formId: form.id, answers: { q1: "John", q2: "john@example.com", q3: 3, q4: "Slow load times occasionally." } },
      ]);
    } else if (form.slug === "tech-conf-reg") {
      await db.insert(responsesTable).values([
        { formId: form.id, answers: { c1: "Charlie", c2: "vip", c3: ["frontend", "ai"], c4: "2026-06-15" } },
        { formId: form.id, answers: { c1: "Dave", c2: "standard", c3: ["backend", "devops"], c4: "2026-06-16" } },
      ]);
    } else if (form.slug === "wellness-checkin") {
      await db.insert(responsesTable).values([
        { formId: form.id, answers: { w1: 7, w2: 4, w3: false, w4: "Feeling good!" } },
        { formId: form.id, answers: { w1: 5, w2: 2, w3: true, w4: "A bit burnt out." } },
      ]);
    }
  }

  console.log("Seeding completed successfully! ✅");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
