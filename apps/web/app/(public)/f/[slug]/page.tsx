"use client";

import { use, useState } from "react";
import { api } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { Checkbox } from "~/components/ui/checkbox";
import { Textarea } from "~/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { toast } from "sonner";
import { Loader2, CheckCircle2, Lock, AlertTriangle, ShieldCheck } from "lucide-react";
import { FormField } from "@repo/services/forms/schema";

export default function PublicFormPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  
  const [password, setPassword] = useState("");
  const [enteredPassword, setEnteredPassword] = useState("");
  
  const { data: form, isLoading, error } = api.forms.getBySlug.useQuery(
    { slug, password: enteredPassword || undefined },
    { retry: false }
  );

  const submitResponse = api.responses.submit.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Form submitted successfully!");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to submit form");
    },
  });

  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleInputChange = (id: string, value: any) => {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleMultiSelectChange = (id: string, value: string, checked: boolean) => {
    const current = answers[id] || [];
    if (checked) {
      setAnswers((prev) => ({ ...prev, [id]: [...current, value] }));
    } else {
      setAnswers((prev) => ({ ...prev, [id]: current.filter((v: string) => v !== value) }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    submitResponse.mutate({
      formId: form.id,
      answers,
      password: enteredPassword || undefined,
    });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEnteredPassword(password);
  };

  // Evaluate Display Logic (Conditional visibility)
  const isFieldVisible = (fieldId: string) => {
    if (!form) return false;
    const rules = (form as any).conditionalRules || [];
    const fieldRules = rules.filter((r: any) => r.fieldId === fieldId);
    if (fieldRules.length === 0) return true;

    return fieldRules.every((rule: any) => {
      const sourceVal = answers[rule.dependsOnFieldId];
      if (rule.operator === "equals") {
        return String(sourceVal ?? "") === rule.value;
      }
      if (rule.operator === "not_equals") {
        return String(sourceVal ?? "") !== rule.value;
      }
      if (rule.operator === "contains") {
        return String(sourceVal ?? "").toLowerCase().includes(rule.value.toLowerCase());
      }
      if (rule.operator === "filled") {
        return sourceVal !== undefined && sourceVal !== null && sourceVal !== "";
      }
      return true;
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Handle Password protection gate
  if (form && (form as any).isPasswordProtected) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md shadow-2xl">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10">
              <Lock className="h-6 w-6 text-amber-500" />
            </div>
            <CardTitle className="text-2xl font-bold">Password Protected</CardTitle>
            <CardDescription>
              This form requires a password to view. Please enter the password below.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handlePasswordSubmit}>
            <CardContent className="space-y-4">
              {enteredPassword !== "" && (
                <p className="text-xs text-center text-destructive font-medium">
                  Incorrect password. Please try again.
                </p>
              )}
              <div className="space-y-2">
                <Label htmlFor="pass">Password</Label>
                <Input
                  id="pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter access password"
                  required
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full">
                Unlock Form
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Form Not Found</CardTitle>
            <CardDescription>This form might be private, unpublished, or the link is incorrect.</CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" onClick={() => window.location.href = "/"}>Go Home</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Handle Form Expiration Warning
  if ((form as any).isExpired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md text-center border-t-8 border-t-destructive">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <CardTitle>Form Expired</CardTitle>
            <CardDescription>
              This form expired on {new Date((form as any).expiresAt).toLocaleString()} and is no longer accepting answers.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" onClick={() => window.location.href = "/"}>Go Home</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Handle Response Limit Warning
  if ((form as any).isLimitReached) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md text-center border-t-8 border-t-destructive">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <CardTitle>Submission Limit Reached</CardTitle>
            <CardDescription>
              This form has reached its response limit ({ (form as any).responseLimit } responses) and is no longer accepting answers.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" onClick={() => window.location.href = "/"}>Go Home</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="h-6 w-6 text-primary" />
            </div>
            <CardTitle>Thank You!</CardTitle>
            <CardDescription>Your response has been recorded.</CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" onClick={() => setSubmitted(false)}>Submit Another Response</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const fields = (form.fields as FormField[]) || [];

  const themes: Record<string, { container: string; card: string; title: string; desc: string; button: string }> = {
    slate: {
      container: "min-h-screen bg-slate-50/70 dark:bg-slate-900 py-12 px-4 transition-colors",
      card: "border-t-8 border-t-slate-800 bg-white dark:bg-slate-950 dark:border-slate-800 shadow-xl",
      title: "text-3xl font-extrabold text-slate-900 dark:text-slate-50",
      desc: "text-lg text-slate-600 dark:text-slate-400",
      button: "bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-50 dark:hover:bg-slate-200 dark:text-slate-900",
    },
    indigo: {
      container: "min-h-screen bg-slate-950 text-slate-100 py-12 px-4 transition-colors bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/40 via-slate-950 to-slate-950",
      card: "border border-indigo-500/20 bg-slate-900/60 backdrop-blur-md shadow-indigo-500/10 shadow-2xl",
      title: "text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 to-purple-400",
      desc: "text-lg text-indigo-200/70",
      button: "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20 shadow-lg",
    },
    moss: {
      container: "min-h-screen bg-stone-50/60 dark:bg-stone-900 py-12 px-4 transition-colors bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-emerald-50/30 via-stone-50/60 to-stone-50/60 dark:from-emerald-950/20",
      card: "border-t-8 border-t-emerald-800 bg-white dark:bg-stone-950 dark:border-emerald-800 shadow-xl",
      title: "text-3xl font-extrabold text-emerald-900 dark:text-emerald-100",
      desc: "text-lg text-emerald-800/70 dark:text-emerald-200/50",
      button: "bg-emerald-800 hover:bg-emerald-700 text-white shadow-emerald-800/10 shadow-md",
    },
    rose: {
      container: "min-h-screen bg-rose-50/40 dark:bg-zinc-950 py-12 px-4 transition-colors bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-pink-50/30 via-rose-50/40 to-rose-50/40 dark:from-pink-950/15",
      card: "border-t-8 border-t-rose-500 bg-white dark:bg-zinc-900 dark:border-rose-500/80 shadow-2xl",
      title: "text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-rose-600 to-orange-500 dark:from-rose-400 dark:to-orange-400",
      desc: "text-lg text-rose-800/60 dark:text-rose-200/40",
      button: "bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/20 shadow-lg",
    },
    breeze: {
      container: "min-h-screen bg-sky-50/50 dark:bg-zinc-950 py-12 px-4 transition-colors bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-cyan-50/40 via-sky-50/50 to-sky-50/50 dark:from-cyan-950/10",
      card: "border-t-8 border-t-cyan-500 bg-white dark:bg-zinc-900 dark:border-cyan-500 shadow-xl",
      title: "text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-cyan-600 to-blue-600 dark:from-cyan-400 dark:to-blue-400",
      desc: "text-lg text-cyan-800/60 dark:text-cyan-200/40",
      button: "bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/10 shadow-md",
    },
  };

  const selectedTheme = (themes[(form as any).theme || "slate"] || themes.slate) as {
    container: string;
    card: string;
    title: string;
    desc: string;
    button: string;
  };

  return (
    <div className={selectedTheme.container}>
      <div className="mx-auto max-w-2xl">
        <form onSubmit={handleSubmit}>
          <Card className={selectedTheme.card}>
            <CardHeader>
              <CardTitle className={selectedTheme.title}>{form.title}</CardTitle>
              {form.description && <CardDescription className={selectedTheme.desc}>{form.description}</CardDescription>}
            </CardHeader>
            <CardContent className="space-y-8">
              {enteredPassword !== "" && (
                <div className="flex items-center gap-2 rounded-md bg-emerald-500/10 p-3 text-xs font-medium text-emerald-600 border border-emerald-500/20">
                  <ShieldCheck className="h-4 w-4" /> Password verified. Secure connection established.
                </div>
              )}
              {fields.filter(f => isFieldVisible(f.id)).map((field) => (
                <div key={field.id} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-base font-semibold">
                      {field.label} {field.required && <span className="text-destructive">*</span>}
                    </Label>
                    {field.helpText && <p className="text-sm text-muted-foreground">{field.helpText}</p>}
                  </div>

                  {field.type === "text" && (
                    <Input
                      required={field.required}
                      placeholder="Your answer"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      minLength={field.validations?.min}
                      maxLength={field.validations?.max}
                      pattern={field.validations?.pattern}
                    />
                  )}

                  {field.type === "long_text" && (
                    <Textarea
                      required={field.required}
                      placeholder="Your long answer"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      minLength={field.validations?.min}
                      maxLength={field.validations?.max}
                      rows={5}
                    />
                  )}

                  {field.type === "email" && (
                    <Input
                      type="email"
                      required={field.required}
                      placeholder="email@example.com"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      pattern={field.validations?.pattern}
                    />
                  )}

                  {field.type === "number" && (
                    <Input
                      type="number"
                      required={field.required}
                      placeholder="0"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      min={field.validations?.min}
                      max={field.validations?.max}
                    />
                  )}

                  {field.type === "select" && (
                    <Select
                      required={field.required}
                      onValueChange={(val) => handleInputChange(field.id, val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select an option" />
                      </SelectTrigger>
                      <SelectContent>
                        {(field.options || []).map((opt: any) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {field.type === "multi_select" && (
                    <div className="grid gap-2">
                      {(field.options || []).map((opt: any) => (
                        <div key={opt.value} className="flex items-center space-x-2">
                          <Checkbox
                            id={`${field.id}-${opt.value}`}
                            checked={(answers[field.id] || []).includes(opt.value)}
                            onCheckedChange={(checked) => handleMultiSelectChange(field.id, opt.value, !!checked)}
                          />
                          <Label htmlFor={`${field.id}-${opt.value}`}>{opt.label}</Label>
                        </div>
                      ))}
                    </div>
                  )}

                  {field.type === "rating" && (
                    <RadioGroup
                      className="flex gap-2"
                      value={String(answers[field.id] || "")}
                      onValueChange={(val) => handleInputChange(field.id, Number(val))}
                      required={field.required}
                    >
                      {[1, 2, 3, 4, 5].map((num) => (
                        <div key={num} className="flex flex-col items-center gap-1">
                          <RadioGroupItem value={String(num)} id={`${field.id}-${num}`} className="peer sr-only" />
                          <Label
                            htmlFor={`${field.id}-${num}`}
                            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border-2 border-muted bg-popover hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary peer-data-[state=checked]:text-primary-foreground"
                          >
                            {num}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}

                  {field.type === "date" && (
                    <Input
                      type="date"
                      required={field.required}
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                    />
                  )}

                  {field.type === "checkbox" && (
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id={field.id}
                        checked={!!answers[field.id]}
                        onCheckedChange={(checked) => handleInputChange(field.id, !!checked)}
                        required={field.required}
                      />
                      <Label htmlFor={field.id}>{(field as any).checkboxLabel || "Agree to terms"}</Label>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
            <CardFooter className="border-t bg-muted/10 pt-6">
              <Button type="submit" size="lg" className={`w-full sm:w-auto ${selectedTheme.button}`} disabled={submitResponse.isPending}>
                {submitResponse.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Response
              </Button>
            </CardFooter>
          </Card>
        </form>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Powered by <span className="font-semibold">FormBuilder SaaS</span>
        </p>
      </div>
    </div>
  );
}
