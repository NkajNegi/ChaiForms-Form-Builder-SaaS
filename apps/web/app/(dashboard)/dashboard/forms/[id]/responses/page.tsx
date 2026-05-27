import { api } from "~/trpc/server";
export const dynamic = "force-dynamic";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { FormField } from "@repo/services/forms/schema";
import { CsvExportButton } from "~/components/csv-export-button";
import { ResponsesTable } from "~/components/responses-table";
import { AnalyticsClient } from "~/components/analytics-client";

export default async function ResponsesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await api.forms.getById.query({ id });
  const responses = await api.responses.listByForm.query({ formId: id });

  if (!form) return <div>Form not found</div>;

  const fields = form.fields as FormField[];

  // Calculate dynamic average rating across all rating fields
  const ratingFields = fields.filter((f) => f.type === "rating");
  let averageRatingText = "N/A";
  if (ratingFields.length > 0 && responses.length > 0) {
    let totalScore = 0;
    let totalRatingsCount = 0;
    responses.forEach((r: any) => {
      ratingFields.forEach((rf) => {
        const val = (r.answers as any)?.[rf.id];
        if (typeof val === "number") {
          totalScore += val;
          totalRatingsCount++;
        }
      });
    });
    if (totalRatingsCount > 0) {
      averageRatingText = `${(totalScore / totalRatingsCount).toFixed(1)} / 5`;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Responses</h2>
            <p className="text-muted-foreground">{form.title}</p>
          </div>
        </div>
        <CsvExportButton responses={responses as any} fields={fields} formTitle={form.title} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Responses</CardDescription>
            <CardTitle className="text-3xl">{responses.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Rating</CardDescription>
            <CardTitle className="text-3xl">{averageRatingText}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Status</CardDescription>
            <CardTitle className="text-3xl">{form.isPublished ? "Active" : "Draft"}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <AnalyticsClient responses={responses as any} fields={fields} />

      <Card>
        <CardHeader>
          <CardTitle>Individual Submissions</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsesTable responses={responses as any} fields={fields} />
        </CardContent>
      </Card>
    </div>
  );
}
