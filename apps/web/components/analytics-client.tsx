"use client";

import React, { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { FormField } from "@repo/services/forms/schema";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Cell,
  Legend,
} from "recharts";
import { Calendar, CheckCircle2, TrendingUp, BarChart3, Star } from "lucide-react";

interface AnalyticsClientProps {
  responses: Array<{
    id: string;
    submittedAt: string | Date;
    answers: Record<string, any>;
  }>;
  fields: FormField[];
}

export function AnalyticsClient({ responses, fields }: AnalyticsClientProps) {
  // 1. Process submissions timeline (last 15 days)
  const timelineData = useMemo(() => {
    const datesMap: Record<string, number> = {};
    
    // Initialize last 15 days with 0
    for (let i = 14; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      datesMap[key] = 0;
    }

    // Populate actual submission counts
    responses.forEach((res) => {
      const dateStr = new Date(res.submittedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      if (dateStr in datesMap) {
        datesMap[dateStr] = (datesMap[dateStr] || 0) + 1;
      } else {
        // Fallback for dates outside the last 15 days
        datesMap[dateStr] = 1;
      }
    });

    return Object.entries(datesMap).map(([date, count]) => ({
      date,
      count,
    }));
  }, [responses]);

  // 2. Process option breakdowns for Choice Fields
  const choiceQuestions = useMemo(() => {
    return fields.filter((f) => f.type === "select" || f.type === "multi_select");
  }, [fields]);

  const choiceFieldsBreakdown = useMemo(() => {
    const breakdowns: Record<string, Array<{ name: string; value: number }>> = {};

    choiceQuestions.forEach((q) => {
      const counts: Record<string, number> = {};
      
      // Initialize options with 0
      (q.options || []).forEach((opt) => {
        counts[opt.label] = 0;
      });

      responses.forEach((res) => {
        const ans = res.answers[q.id];
        if (ans) {
          if (Array.isArray(ans)) {
            // multi_select case
            ans.forEach((val) => {
              const matchedLabel = (q.options || []).find((o) => o.value === val)?.label || val;
              counts[matchedLabel] = (counts[matchedLabel] || 0) + 1;
            });
          } else {
            // select case
            const matchedLabel = (q.options || []).find((o) => o.value === ans)?.label || ans;
            counts[matchedLabel] = (counts[matchedLabel] || 0) + 1;
          }
        }
      });

      breakdowns[q.id] = Object.entries(counts).map(([name, value]) => ({
        name,
        value,
      }));
    });

    return breakdowns;
  }, [choiceQuestions, responses]);

  // Colors for option breakdown charts
  const CHART_COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#ec4899"];

  return (
    <div className="space-y-6">
      {/* Analytics Submissions Timeline */}
      <Card className="border border-border/85 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4.5 w-4.5 text-violet-600" /> Submissions Activity (Last 15 Days)
          </CardTitle>
          <CardDescription>Visual timeline tracking submission volumes over time.</CardDescription>
        </CardHeader>
        <CardContent className="h-72 pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(255, 255, 255, 0.95)",
                  borderColor: "#cbd5e1",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Area type="monotone" dataKey="count" name="Submissions" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCount)" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Choice questions option distribution breakdown */}
      {choiceQuestions.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2">
          {choiceQuestions.map((q) => {
            const data = choiceFieldsBreakdown[q.id] || [];
            return (
              <Card key={q.id} className="border border-border/85 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-violet-600" /> Options Breakdown: {q.label}
                  </CardTitle>
                  <CardDescription>Response selections distribution breakdown.</CardDescription>
                </CardHeader>
                <CardContent className="h-60 pt-4">
                  {data.length === 0 || data.every(d => d.value === 0) ? (
                    <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                      No options selected yet.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                        <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                        <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} width={80} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "rgba(255, 255, 255, 0.95)",
                            borderRadius: "6px",
                            fontSize: "11px",
                          }}
                        />
                        <Bar dataKey="value" name="SubmissionsCount" radius={[0, 4, 4, 0]}>
                          {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
