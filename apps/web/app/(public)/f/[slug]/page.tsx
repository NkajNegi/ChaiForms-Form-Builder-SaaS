"use client";

import { use, useState, useEffect, useRef } from "react";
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
import { Loader2, CheckCircle2, Lock, AlertTriangle, ShieldCheck, ArrowLeft, ArrowRight, PenTool } from "lucide-react";
import { FormField } from "@repo/services/forms/schema";
import { cn } from "~/lib/utils";

// Self-contained Signature Pad Component
function SignaturePad({ value, onChange, theme }: { value: string; onChange: (v: string) => void; theme: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set line styling based on background theme
    const isDark = theme === "indigo" || theme === "rose" || theme === "breeze";
    ctx.strokeStyle = isDark ? "#ffffff" : "#1e293b";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [theme]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    isDrawing.current = true;
    draw(e);
  };

  const stopDrawing = () => {
    isDrawing.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    onChange(dataUrl);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !isDrawing.current) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    
    let clientX = 0;
    let clientY = 0;
    if ("touches" in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0]?.clientX || 0;
      clientY = e.touches[0]?.clientY || 0;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    onChange("");
  };

  return (
    <div className="space-y-2">
      <div className="border border-dashed border-foreground/30 rounded-lg overflow-hidden bg-foreground/5 relative">
        <canvas
          ref={canvasRef}
          width={500}
          height={150}
          className="w-full h-[150px] cursor-crosshair touch-none"
          onMouseDown={startDrawing}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onMouseMove={draw}
          onTouchStart={startDrawing}
          onTouchEnd={stopDrawing}
          onTouchMove={draw}
        />
        {value && (
          <span className="absolute top-2 right-2 text-[9px] bg-emerald-500 text-white px-2 py-0.5 rounded-full font-bold">
            Signed
          </span>
        )}
      </div>
      <Button type="button" variant="outline" size="sm" onClick={clear} className="text-[11px] h-7 px-3 border-foreground/20">
        Clear Signature
      </Button>
    </div>
  );
}

export default function PublicFormPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  
  const [password, setPassword] = useState("");
  const [enteredPassword, setEnteredPassword] = useState("");
  
  const { data: form, isLoading } = api.forms.getBySlug.useQuery(
    { slug, password: enteredPassword || undefined },
    { retry: false }
  );

  const submitResponse = api.responses.submit.useMutation({
    onSuccess: async () => {
      setSubmitted(true);
      toast.success("Form submitted successfully!");
      try {
        const confetti = (await import("canvas-confetti")).default;
        confetti({
          particleCount: 150,
          spread: 85,
          origin: { y: 0.6 }
        });
      } catch (err) {
        console.error("Failed to load confetti", err);
      }
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to submit form");
    },
  });

  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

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

  // Group fields into wizard pages by page breaks
  const rawFields = (form?.fields as FormField[]) || [];
  const pages: FormField[][] = [[]];
  rawFields.forEach((f) => {
    if (f.type === "page_break") {
      pages.push([]);
    } else {
      pages[pages.length - 1]?.push(f);
    }
  });
  // Filter out empty pages
  const activePages = pages.filter((p) => p.length > 0);

  const validatePage = (pageIndex: number): boolean => {
    const pageFields = activePages[pageIndex] || [];
    for (const field of pageFields) {
      if (!isFieldVisible(field.id)) continue;
      if (field.required) {
        const val = answers[field.id];
        if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
          toast.error(field.validations?.customErrorMsg || `${field.label} is required.`);
          return false;
        }
      }
      
      // Custom type validations
      if (field.type === "email" && answers[field.id]) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(answers[field.id])) {
          toast.error(field.validations?.customErrorMsg || `${field.label} must be a valid email.`);
          return false;
        }
      }

      if (["text", "long_text"].includes(field.type) && answers[field.id]) {
        const val = String(answers[field.id]);
        if (field.validations?.min && val.length < field.validations.min) {
          toast.error(field.validations.customErrorMsg || `${field.label} must be at least ${field.validations.min} characters.`);
          return false;
        }
        if (field.validations?.max && val.length > field.validations.max) {
          toast.error(field.validations.customErrorMsg || `${field.label} must be at most ${field.validations.max} characters.`);
          return false;
        }
        if (field.validations?.pattern) {
          const reg = new RegExp(field.validations.pattern);
          if (!reg.test(val)) {
            toast.error(field.validations.customErrorMsg || `${field.label} format is invalid.`);
            return false;
          }
        }
      }

      if (["number", "rating"].includes(field.type) && answers[field.id] !== undefined && answers[field.id] !== null && answers[field.id] !== "") {
        const val = Number(answers[field.id]);
        if (field.validations?.min && val < field.validations.min) {
          toast.error(field.validations.customErrorMsg || `${field.label} must be at least ${field.validations.min}.`);
          return false;
        }
        if (field.validations?.max && val > field.validations.max) {
          toast.error(field.validations.customErrorMsg || `${field.label} must be at most ${field.validations.max}.`);
          return false;
        }
      }
    }
    return true;
  };

  const handleNextPage = () => {
    if (validatePage(currentPage)) {
      setCurrentPage((prev) => Math.min(prev + 1, activePages.length - 1));
    }
  };

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    
    // Validate final page before submitting
    if (!validatePage(currentPage)) return;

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

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    );
  }

  // Password gates
  if (form && (form as any).isPasswordProtected) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50/70 dark:bg-slate-900 p-4">
        <Card className="w-full max-w-md shadow-xl border border-border">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10">
              <Lock className="h-6 w-6 text-amber-500" />
            </div>
            <CardTitle className="text-xl font-bold">Password Protected</CardTitle>
            <CardDescription className="text-xs">
              This form is protected by the creator. Enter the correct password to unlock access.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handlePasswordSubmit}>
            <CardContent className="space-y-4">
              {enteredPassword !== "" && (
                <p className="text-xs text-center text-red-500 font-semibold">
                  Access Denied. Incorrect password.
                </p>
              )}
              <div className="space-y-2">
                <Label htmlFor="pass">Access Password</Label>
                <Input
                  id="pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password..."
                  className="focus-visible:ring-violet-500"
                  required
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold">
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
      <div className="flex min-h-screen items-center justify-center bg-slate-50/70 p-4">
        <Card className="w-full max-w-md text-center shadow-lg border border-border">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <CardTitle className="text-lg">Form Unavailable</CardTitle>
            <CardDescription className="text-xs">
              This form may be set to private, archived, or is no longer accepting answers.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" size="sm" onClick={() => window.location.href = "/"}>Go Home</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Expiry gate
  if ((form as any).isExpired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50/70 p-4">
        <Card className="w-full max-w-md text-center shadow-lg border-t-4 border-t-red-500">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <CardTitle>Form Expired</CardTitle>
            <CardDescription className="text-xs">
              This form has expired on {new Date((form as any).expiresAt).toLocaleString()}.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" size="sm" onClick={() => window.location.href = "/"}>Go Home</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // Response limit gate
  if ((form as any).isLimitReached) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50/70 p-4">
        <Card className="w-full max-w-md text-center shadow-lg border-t-4 border-t-red-500">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <CardTitle>Limit Reached</CardTitle>
            <CardDescription className="text-xs">
              This form has reached its response cap and is closed to new entries.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" size="sm" onClick={() => window.location.href = "/"}>Go Home</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50/70 dark:bg-slate-900 p-4">
        <Card className="w-full max-w-md text-center shadow-2xl border border-border">
          <CardHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/30">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">Response Recorded!</CardTitle>
            <CardDescription className="text-xs">
              Thank you for your time. Your submission has been captured successfully.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button variant="outline" size="sm" onClick={() => {
              setAnswers({});
              setCurrentPage(0);
              setSubmitted(false);
            }}>
              Submit another response
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const themes: Record<string, { container: string; card: string; title: string; desc: string; button: string }> = {
    slate: {
      container: "min-h-screen bg-slate-50/70 dark:bg-slate-900 py-12 px-4 transition-colors duration-300",
      card: "border border-border/80 bg-white dark:bg-slate-950 shadow-xl",
      title: "text-2xl font-extrabold text-slate-950 dark:text-slate-50",
      desc: "text-sm text-slate-600 dark:text-slate-400 mt-2",
      button: "bg-slate-950 hover:bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200",
    },
    indigo: {
      container: "min-h-screen bg-slate-950 text-slate-100 py-12 px-4 transition-colors duration-300 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/35 via-slate-950 to-slate-950",
      card: "border border-indigo-500/20 bg-slate-900/50 backdrop-blur-md shadow-2xl shadow-indigo-500/5",
      title: "text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 to-purple-400",
      desc: "text-sm text-indigo-300/80 mt-2",
      button: "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/10",
    },
    moss: {
      container: "min-h-screen bg-stone-50/80 dark:bg-stone-900 py-12 px-4 transition-colors duration-300",
      card: "border border-emerald-800/20 bg-white dark:bg-stone-950 shadow-xl",
      title: "text-2xl font-extrabold text-emerald-950 dark:text-emerald-100",
      desc: "text-sm text-emerald-800/80 dark:text-emerald-200/60 mt-2",
      button: "bg-emerald-850 hover:bg-emerald-800 text-white dark:bg-emerald-800",
    },
    rose: {
      container: "min-h-screen bg-rose-50/30 dark:bg-zinc-950 py-12 px-4 transition-colors duration-300 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-pink-50/30 via-rose-50/30 to-rose-50/30 dark:from-pink-950/10",
      card: "border border-rose-200 bg-white dark:bg-zinc-900 dark:border-rose-950 shadow-2xl",
      title: "text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-rose-600 to-orange-500",
      desc: "text-sm text-rose-800/70 dark:text-rose-200/50 mt-2",
      button: "bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/10",
    },
    breeze: {
      container: "min-h-screen bg-sky-50/40 dark:bg-zinc-950 py-12 px-4 transition-colors duration-300 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-cyan-50/30 via-sky-50/40 to-sky-50/40 dark:from-cyan-950/10",
      card: "border border-cyan-200 bg-white dark:bg-zinc-900 dark:border-cyan-950 shadow-xl",
      title: "text-2xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-cyan-600 to-blue-600",
      desc: "text-sm text-cyan-800/70 dark:text-cyan-200/50 mt-2",
      button: "bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/10",
    },
  };

  const selectedTheme = (themes[(form as any).theme || "slate"] || themes.slate)!;

  // Active questions on the current page
  const currentPageFields = activePages[currentPage] || [];
  const isMultiPage = activePages.length > 1;

  // Keyboard Shortcuts Hook
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInputActive = activeEl && (
        activeEl.tagName === "INPUT" ||
        activeEl.tagName === "TEXTAREA" ||
        activeEl.getAttribute("contenteditable") === "true"
      );
      
      if (isInputActive) {
        if (e.key === "Enter" && activeEl.tagName === "INPUT") {
          e.preventDefault();
          if (currentPage < activePages.length - 1) {
            handleNextPage();
          } else {
            const submitBtn = document.querySelector('button[type="submit"]') as HTMLButtonElement;
            submitBtn?.click();
          }
        }
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        if (currentPage < activePages.length - 1) {
          handleNextPage();
        } else {
          const submitBtn = document.querySelector('button[type="submit"]') as HTMLButtonElement;
          submitBtn?.click();
        }
      } else if (e.key === "ArrowLeft" || (e.key === "Backspace" && isMultiPage)) {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key >= "1" && e.key <= "9") {
        const index = Number(e.key) - 1;
        const visibleFields = currentPageFields.filter(f => isFieldVisible(f.id));
        const ratingField = visibleFields.find(f => f.type === "rating");
        const selectField = visibleFields.find(f => f.type === "select");
        const multiSelectField = visibleFields.find(f => f.type === "multi_select");

        if (ratingField && index >= 0 && index < 5) {
          handleInputChange(ratingField.id, index + 1);
        } else if (selectField && selectField.options && index >= 0 && index < selectField.options.length) {
          const opt = selectField.options[index];
          if (opt) {
            handleInputChange(selectField.id, opt.value);
          }
        } else if (multiSelectField && multiSelectField.options && index >= 0 && index < multiSelectField.options.length) {
          const opt = multiSelectField.options[index];
          if (opt) {
            const currentSelected = answers[multiSelectField.id] || [];
            const isAlreadySelected = currentSelected.includes(opt.value);
            handleMultiSelectChange(multiSelectField.id, opt.value, !isAlreadySelected);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPage, answers, currentPageFields, activePages, isMultiPage]);

  return (
    <div className={selectedTheme.container}>
      <div className="mx-auto max-w-2xl space-y-4">
        {/* Premium SVG Radial Progress Ring for Multi-Page Wizard */}
        {isMultiPage && (
          <div className="flex items-center justify-between p-4 rounded-2xl bg-card/40 border border-border/40 backdrop-blur-md shadow-sm transition-all duration-300">
            <div className="space-y-1">
              <div className="text-[10px] font-extrabold text-indigo-500 uppercase tracking-widest">
                Step Progress
              </div>
              <h4 className="text-sm font-bold text-foreground">
                Question Block {currentPage + 1} of {activePages.length}
              </h4>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1 font-medium mt-0.5">
                <span>Press</span> 
                <kbd className="px-1.5 py-0.5 rounded bg-muted/65 border text-[9px] font-mono font-bold text-foreground">Enter</kbd> 
                <span>to go next, or</span> 
                <kbd className="px-1.5 py-0.5 rounded bg-muted/65 border text-[9px] font-mono font-bold text-foreground">Backspace</kbd> 
                <span>to go back</span>
              </p>
            </div>
            <div className="relative h-12 w-12 flex items-center justify-center shrink-0">
              <svg className="h-full w-full -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r="18"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  className="text-muted/20"
                  fill="transparent"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="18"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  className="text-indigo-500 transition-all duration-500"
                  strokeDasharray={`${2 * Math.PI * 18}`}
                  strokeDashoffset={`${2 * Math.PI * 18 * (1 - (currentPage + 1) / activePages.length)}`}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <span className="absolute text-[10px] font-extrabold text-foreground">
                {Math.round(((currentPage + 1) / activePages.length) * 100)}%
              </span>
            </div>
          </div>
        )}

        <form onSubmit={currentPage === activePages.length - 1 ? handleSubmit : (e) => e.preventDefault()}>
          <Card className={selectedTheme.card}>
            <CardHeader className="pb-6">
              {currentPage === 0 ? (
                <>
                  <CardTitle className={selectedTheme.title}>{form.title}</CardTitle>
                  {form.description && <CardDescription className={selectedTheme.desc}>{form.description}</CardDescription>}
                </>
              ) : (
                <div className="border-b pb-2">
                  <h3 className="text-sm font-bold opacity-60 uppercase tracking-wider">{form.title}</h3>
                  <p className="text-xs text-muted-foreground">Please complete the step questions below.</p>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-8">
              {enteredPassword !== "" && currentPage === 0 && (
                <div className="flex items-center gap-2 rounded-md bg-emerald-500/10 p-3 text-xs font-medium text-emerald-600 border border-emerald-500/20 w-fit">
                  <ShieldCheck className="h-4 w-4" /> Secure unlocked connection.
                </div>
              )}

              {currentPageFields.filter(f => isFieldVisible(f.id)).map((field) => (
                <div key={field.id} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-base font-semibold text-foreground">
                      {field.label} {field.required && <span className="text-destructive font-bold">*</span>}
                    </Label>
                    {field.helpText && <p className="text-xs text-muted-foreground">{field.helpText}</p>}
                  </div>

                  {field.type === "text" && (
                    <Input
                      placeholder="Your short answer"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      className="focus-visible:ring-violet-500 bg-background"
                      minLength={field.validations?.min}
                      maxLength={field.validations?.max}
                      pattern={field.validations?.pattern}
                    />
                  )}

                  {field.type === "long_text" && (
                    <Textarea
                      placeholder="Your long answer"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      className="focus-visible:ring-violet-500 resize-none bg-background"
                      minLength={field.validations?.min}
                      maxLength={field.validations?.max}
                      rows={4}
                    />
                  )}

                  {field.type === "email" && (
                    <Input
                      type="email"
                      placeholder="name@address.com"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      className="focus-visible:ring-violet-500 bg-background"
                      pattern={field.validations?.pattern}
                    />
                  )}

                  {field.type === "number" && (
                    <Input
                      type="number"
                      placeholder="0"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      className="focus-visible:ring-violet-500 bg-background"
                      min={field.validations?.min}
                      max={field.validations?.max}
                    />
                  )}

                  {field.type === "select" && (
                    <Select
                      onValueChange={(val) => handleInputChange(field.id, val)}
                      value={answers[field.id] || ""}
                    >
                      <SelectTrigger className="focus:ring-violet-500 bg-background">
                        <SelectValue placeholder="Select dropdown choice..." />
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
                    <div className="grid gap-2 p-1 border rounded-lg bg-background/5">
                      {(field.options || []).map((opt: any, optIndex) => (
                        <div key={opt.value} className="flex items-center justify-between p-2 rounded hover:bg-muted/10">
                          <div className="flex items-center space-x-2 w-full">
                            <Checkbox
                              id={`${field.id}-${opt.value}`}
                              checked={(answers[field.id] || []).includes(opt.value)}
                              onCheckedChange={(checked) => handleMultiSelectChange(field.id, opt.value, !!checked)}
                              className="border-foreground/30 focus-visible:ring-violet-500"
                            />
                            <Label htmlFor={`${field.id}-${opt.value}`} className="cursor-pointer text-sm w-full font-medium">{opt.label}</Label>
                          </div>
                          {optIndex < 9 && (
                            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-muted/40 border text-[9px] font-mono font-bold text-muted-foreground/80 select-none">
                              {optIndex + 1}
                            </kbd>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {field.type === "rating" && (
                    <div className="space-y-2">
                      <RadioGroup
                        className="flex flex-wrap gap-2"
                        value={String(answers[field.id] || "")}
                        onValueChange={(val) => handleInputChange(field.id, Number(val))}
                      >
                        {[1, 2, 3, 4, 5].map((num) => (
                          <div key={num} className="flex flex-col items-center">
                            <RadioGroupItem value={String(num)} id={`${field.id}-${num}`} className="peer sr-only" />
                            <Label
                              htmlFor={`${field.id}-${num}`}
                              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border-2 border-border/80 bg-background hover:bg-muted peer-data-[state=checked]:border-violet-600 peer-data-[state=checked]:bg-violet-600 peer-data-[state=checked]:text-white font-bold transition-all text-xs relative"
                            >
                              {num}
                              <span className="absolute -bottom-1 -right-1 flex h-3 w-3 items-center justify-center rounded bg-muted border text-[7px] font-mono text-muted-foreground/70 scale-75 select-none font-bold">
                                {num}
                              </span>
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>
                  )}

                  {field.type === "date" && (
                    <Input
                      type="date"
                      value={answers[field.id] || ""}
                      onChange={(e) => handleInputChange(field.id, e.target.value)}
                      className="focus-visible:ring-violet-500 bg-background"
                    />
                  )}

                  {field.type === "checkbox" && (
                    <div className="flex items-center space-x-2 p-1">
                      <Checkbox
                        id={field.id}
                        checked={!!answers[field.id]}
                        onCheckedChange={(checked) => handleInputChange(field.id, !!checked)}
                        className="border-foreground/30 focus-visible:ring-violet-500"
                      />
                      <Label htmlFor={field.id} className="cursor-pointer text-sm font-medium">
                        {(field as any).checkboxLabel || "Accept Terms"}
                      </Label>
                    </div>
                  )}

                  {field.type === "signature" && (
                    <SignaturePad
                      value={answers[field.id] || ""}
                      onChange={(val) => handleInputChange(field.id, val)}
                      theme={(form as any).theme || "slate"}
                    />
                  )}

                </div>
              ))}
            </CardContent>

            {/* Pagination Back/Next controls */}
            <CardFooter className="flex justify-between border-t bg-muted/5 pt-5">
              {isMultiPage ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handlePrevPage}
                    disabled={currentPage === 0}
                    className="h-9 px-4 font-semibold text-xs border-foreground/20"
                  >
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back
                  </Button>
                  {currentPage < activePages.length - 1 ? (
                    <Button
                      type="button"
                      onClick={handleNextPage}
                      className={cn("h-9 px-4 font-semibold text-xs bg-violet-600 hover:bg-violet-700 text-white")}
                    >
                      Next <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={submitResponse.isPending}
                      className={cn("h-9 px-5 font-semibold text-xs bg-violet-600 hover:bg-violet-700 text-white")}
                    >
                      {submitResponse.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                      Submit Form
                    </Button>
                  )}
                </>
              ) : (
                <Button
                  type="submit"
                  disabled={submitResponse.isPending}
                  className={cn("w-full sm:w-auto h-10 px-6 font-semibold text-xs bg-violet-600 hover:bg-violet-700 text-white")}
                >
                  {submitResponse.isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                  Submit Response
                </Button>
              )}
            </CardFooter>
          </Card>
        </form>
        <p className="mt-8 text-center text-[10px] uppercase font-bold tracking-wider text-muted-foreground/60">
          Powered by <span className="text-violet-600 font-extrabold">sassforms.io</span>
        </p>
      </div>
    </div>
  );
}
