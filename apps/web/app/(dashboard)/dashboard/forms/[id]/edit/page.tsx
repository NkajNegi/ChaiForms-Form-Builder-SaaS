"use client";

import { use, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "~/components/ui/card";
import { Label } from "~/components/ui/label";
import { Input } from "~/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { toast } from "sonner";
import Link from "next/link";
import {
  Loader2,
  Plus,
  Trash2,
  GripVertical,
  Settings2,
  Save,
  Send,
  Calendar,
  Hash,
  Lock,
  QrCode,
  Download,
  Eye,
  ArrowLeft,
  Sparkles,
  Laptop,
  Smartphone,
  Check,
  FileCheck,
  Code,
  PenTool,
} from "lucide-react";
import { FormField, FieldType } from "@repo/services/forms/schema";
import { cn } from "~/lib/utils";

export default function EditFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  
  const { data: form, isLoading } = api.forms.getById.useQuery({ id });
  const updateForm = api.forms.update.useMutation({
    onSuccess: () => {
      // Auto-save success, don't spam toast
    },
    onError: (err: any) => {
      toast.error(err.message || "Auto-save failed");
    },
  });

  const [mounted, setMounted] = useState(false);
  const [fields, setFields] = useState<FormField[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "unlisted" | "private">("private");
  const [isPublished, setIsPublished] = useState(false);
  const [theme, setTheme] = useState("slate");

  // Extended fields
  const [slug, setSlug] = useState("");
  const [password, setPassword] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [responseLimit, setResponseLimit] = useState<number | "">("");
  const [conditionalRules, setConditionalRules] = useState<any[]>([]);
  const [webhookUrl, setWebhookUrl] = useState("");

  // Auto-save and View mode states
  const [isSaving, setIsSaving] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [viewMode, setViewMode] = useState<"editor" | "split">("editor");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (form && !isInitialized) {
      setFields((form.fields as FormField[]) || []);
      setTitle(form.title);
      setDescription(form.description || "");
      setVisibility(form.visibility as any);
      setIsPublished(form.isPublished);
      setTheme(form.theme || "slate");
      setSlug(form.slug || "");
      setPassword(form.password || "");
      setExpiresAt(form.expiresAt ? new Date(form.expiresAt).toISOString().slice(0, 16) : "");
      setResponseLimit(form.responseLimit || "");
      setConditionalRules((form.conditionalRules as any[]) || []);
      setWebhookUrl(form.webhookUrl || "");
      setIsInitialized(true);
    }
  }, [form, isInitialized]);

  // Debounced auto-save effect
  useEffect(() => {
    if (!isInitialized) return;

    setIsSaving(true);
    const delayDebounce = setTimeout(() => {
      updateForm.mutate({
        id,
        data: {
          title,
          description,
          fields,
          visibility,
          isPublished,
          theme,
          slug,
          password: password || null,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          responseLimit: responseLimit === "" ? null : Number(responseLimit),
          conditionalRules,
          webhookUrl: webhookUrl || null,
        },
      }, {
        onSuccess: () => {
          setIsSaving(false);
        },
        onError: () => {
          setIsSaving(false);
        }
      });
    }, 1200); // 1.2s debounce

    return () => clearTimeout(delayDebounce);
  }, [title, description, fields, visibility, isPublished, theme, slug, password, expiresAt, responseLimit, conditionalRules, webhookUrl, isInitialized]);

  const addField = (type: FieldType) => {
    const newField: FormField = {
      id: crypto.randomUUID(),
      type,
      label: `New ${type.replace("_", " ")} question`,
      required: false,
    };
    setFields([...fields, newField]);
  };

  const removeField = (fieldId: string) => {
    setFields(fields.filter((f) => f.id !== fieldId));
    setConditionalRules(conditionalRules.filter((r) => r.fieldId !== fieldId && r.dependsOnFieldId !== fieldId));
  };

  const updateField = (fieldId: string, updates: Partial<FormField>) => {
    setFields(fields.map((f) => (f.id === fieldId ? { ...f, ...updates } : f)));
  };

  const handleSaveForce = () => {
    setIsSaving(true);
    updateForm.mutate({
      id,
      data: {
        title,
        description,
        fields,
        visibility,
        isPublished,
        theme,
        slug,
        password: password || null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        responseLimit: responseLimit === "" ? null : Number(responseLimit),
        conditionalRules,
        webhookUrl: webhookUrl || null,
      },
    }, {
      onSuccess: () => {
        setIsSaving(false);
        toast.success("All changes saved!");
      },
      onError: () => {
        setIsSaving(false);
      }
    });
  };

  // Conditional Logic helpers
  const getFieldRules = (fieldId: string) => {
    return conditionalRules.filter((r) => r.fieldId === fieldId);
  };

  const addFieldRule = (fieldId: string) => {
    const dependCandidates = fields.filter((f) => f.id !== fieldId && f.type !== "page_break");
    if (dependCandidates.length === 0) {
      toast.error("You need at least one other question to set display logic.");
      return;
    }
    const defaultRule = {
      id: crypto.randomUUID(),
      fieldId,
      dependsOnFieldId: dependCandidates[0]?.id || "",
      operator: "equals",
      value: "",
    };
    setConditionalRules([...conditionalRules, defaultRule]);
  };

  const removeFieldRule = (ruleId: string) => {
    setConditionalRules(conditionalRules.filter((r) => r.id !== ruleId));
  };

  const updateFieldRule = (ruleId: string, updates: any) => {
    setConditionalRules(conditionalRules.map((r) => (r.id === ruleId ? { ...r, ...updates } : r)));
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    );
  }

  if (!form) return <div className="text-center py-20 text-red-500 font-semibold">Form not found</div>;

  const formUrl = mounted ? `${window.location.origin}/f/${slug}` : "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* Header bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              {title || "Untitled Form"}
              {isSaving ? (
                <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 bg-muted/65 border border-border px-2.5 py-1 rounded-full animate-pulse select-none">
                  <Loader2 className="h-3 w-3 animate-spin text-indigo-500" /> Saving Changes
                </span>
              ) : (
                <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full select-none">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" /> Cloud Synced
                </span>
              )}
            </h1>
            <p className="text-xs text-muted-foreground">Customize questions, preview layouts, and configure endpoints.</p>
          </div>
        </div>
        
        {/* Toggle Viewports / Live Preview and manual save */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-muted p-0.5 rounded-lg border">
            <Button
              variant={viewMode === "editor" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 text-xs font-semibold px-3"
              onClick={() => setViewMode("editor")}
            >
              Editor
            </Button>
            <Button
              variant={viewMode === "split" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 text-xs font-semibold px-3 flex items-center gap-1"
              onClick={() => setViewMode("split")}
            >
              <Eye className="h-3.5 w-3.5 text-violet-600" /> Live Preview
            </Button>
          </div>

          <Button variant="outline" size="sm" asChild className="h-8 text-xs">
            <Link href={`/f/${slug}`} target="_blank">
              <Eye className="mr-1.5 h-3.5 w-3.5" /> View Public
            </Link>
          </Button>
          <Button onClick={handleSaveForce} size="sm" className="h-8 text-xs bg-violet-600 hover:bg-violet-700 text-white font-semibold">
            <Save className="mr-1.5 h-3.5 w-3.5" /> Save Now
          </Button>
        </div>
      </div>

      <div className={cn(
        "grid gap-6",
        viewMode === "split" ? "lg:grid-cols-[1.1fr_0.9fr]" : "lg:grid-cols-[1fr_320px]"
      )}>
        {/* Left Area: Builder */}
        <div className="space-y-6">
          <Card className="border border-border/80 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Form Header</CardTitle>
              <CardDescription>Configure title and introduction details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="title" className="text-xs font-bold text-muted-foreground uppercase">Form Title</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} className="focus-visible:ring-violet-500" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="desc" className="text-xs font-bold text-muted-foreground uppercase">Description</Label>
                <Input id="desc" value={description} onChange={(e) => setDescription(e.target.value)} className="focus-visible:ring-violet-500" />
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
              Questions Checklist ({fields.length})
            </h3>
            
            {fields.length === 0 ? (
              <div className="text-center py-10 border-2 border-dashed rounded-xl bg-muted/20 border-border">
                <p className="text-sm text-muted-foreground">No questions added yet. Click one of the buttons below to add fields.</p>
              </div>
            ) : (
              fields.map((field, index) => {
                const fieldRules = getFieldRules(field.id);
                return (
                  <Card key={field.id} className="relative group border-l-4 border-l-violet-500 border-border/80 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex gap-3">
                        <div className="mt-2 text-muted-foreground/60 cursor-grab">
                          <GripVertical className="h-4.5 w-4.5" />
                        </div>
                        <div className="flex-1 space-y-4">
                          <div className="flex items-center justify-between gap-4">
                            <Input
                              className="text-base font-semibold border-none px-0 focus-visible:ring-0 w-full placeholder:text-muted-foreground/50"
                              value={field.label}
                              onChange={(e) => updateField(field.id, { label: e.target.value })}
                              placeholder="Type your question label..."
                            />
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400 rounded-md border border-violet-100 dark:border-violet-900 select-none mr-1">
                                {field.type.replace("_", " ")}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground disabled:opacity-30"
                                onClick={() => {
                                  if (index === 0) return;
                                  const newFields = [...fields];
                                  const temp = newFields[index - 1]!;
                                  newFields[index - 1] = newFields[index]!;
                                  newFields[index] = temp;
                                  setFields(newFields);
                                }}
                                disabled={index === 0}
                                title="Move Up"
                              >
                                ▲
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground disabled:opacity-30"
                                onClick={() => {
                                  if (index === fields.length - 1) return;
                                  const newFields = [...fields];
                                  const temp = newFields[index + 1]!;
                                  newFields[index + 1] = newFields[index]!;
                                  newFields[index] = temp;
                                  setFields(newFields);
                                }}
                                disabled={index === fields.length - 1}
                                title="Move Down"
                              >
                                ▼
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-500 hover:text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 h-7 w-7 ml-1"
                                onClick={() => removeField(field.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>

                          {field.type !== "page_break" && (
                            <div className="flex items-center gap-6 text-xs border-t pt-3">
                              <div className="flex items-center gap-2">
                                <Switch
                                  id={`req-${field.id}`}
                                  checked={field.required}
                                  onCheckedChange={(checked) => updateField(field.id, { required: checked })}
                                />
                                <Label htmlFor={`req-${field.id}`} className="font-medium cursor-pointer">Required Question</Label>
                              </div>
                            </div>
                          )}

                          {field.type === "page_break" && (
                            <div className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-lg text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
                              --- Visual Step Page Break ---
                            </div>
                          )}

                          {(field.type === "select" || field.type === "multi_select") && (
                            <div className="space-y-3 pt-3 border-t">
                              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Options Selection</Label>
                              <div className="grid gap-2">
                                {(field.options || []).map((opt: any, optIndex: number) => (
                                  <div key={optIndex} className="flex gap-2">
                                    <Input
                                      className="h-8 text-xs focus-visible:ring-violet-500"
                                      value={opt.label}
                                      onChange={(e) => {
                                        const newOpts = [...(field.options || [])];
                                        newOpts[optIndex] = { label: e.target.value, value: e.target.value.toLowerCase().replace(/ /g, "-") };
                                        updateField(field.id, { options: newOpts });
                                      }}
                                    />
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                      onClick={() => {
                                        const newOpts = (field.options || []).filter((_: any, i: number) => i !== optIndex);
                                        updateField(field.id, { options: newOpts });
                                      }}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                ))}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-fit h-8 text-xs font-semibold"
                                  onClick={() => {
                                    const newOpts = [...(field.options || []), { label: "New Option", value: "new-option" }];
                                    updateField(field.id, { options: newOpts });
                                  }}
                                >
                                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Choice
                                </Button>
                              </div>
                            </div>
                          )}

                          {field.type !== "page_break" && (
                            <div className="space-y-3 pt-3 border-t">
                              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Validations & Customs</Label>
                              <div className="grid grid-cols-2 gap-3">
                                {["text", "long_text", "email", "number", "rating"].includes(field.type) && (
                                  <>
                                    <div className="space-y-1">
                                      <Label className="text-[10px] text-muted-foreground font-semibold">
                                        {["number", "rating"].includes(field.type) ? "Min Value" : "Min Length"}
                                      </Label>
                                      <Input
                                        type="number"
                                        className="h-8 text-xs focus-visible:ring-violet-500"
                                        placeholder="No limit"
                                        value={field.validations?.min ?? ""}
                                        onChange={(e) => {
                                          const val = e.target.value === "" ? undefined : Number(e.target.value);
                                          updateField(field.id, {
                                            validations: { ...field.validations, min: val },
                                          });
                                        }}
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-[10px] text-muted-foreground font-semibold">
                                        {["number", "rating"].includes(field.type) ? "Max Value" : "Max Length"}
                                      </Label>
                                      <Input
                                        type="number"
                                        className="h-8 text-xs focus-visible:ring-violet-500"
                                        placeholder="No limit"
                                        value={field.validations?.max ?? ""}
                                        onChange={(e) => {
                                          const val = e.target.value === "" ? undefined : Number(e.target.value);
                                          updateField(field.id, {
                                            validations: { ...field.validations, max: val },
                                          });
                                        }}
                                      />
                                    </div>
                                  </>
                                )}

                                <div className="col-span-2 space-y-1">
                                  <Label className="text-[10px] text-muted-foreground font-semibold">Custom Error Message</Label>
                                  <Input
                                    className="h-8 text-xs focus-visible:ring-violet-500"
                                    placeholder="Overrides standard Zod error message..."
                                    value={field.validations?.customErrorMsg || ""}
                                    onChange={(e) => {
                                      const val = e.target.value === "" ? undefined : e.target.value;
                                      updateField(field.id, {
                                        validations: { ...field.validations, customErrorMsg: val },
                                      });
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Display Logic (Conditional display check) */}
                          {field.type !== "page_break" && (
                            <div className="space-y-3 pt-3 border-t">
                              <div className="flex items-center justify-between">
                                <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                  <Sparkles className="h-3 w-3 text-indigo-500" /> Display Logic (Show/Hide)
                                </Label>
                                {fieldRules.length === 0 && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-[11px] text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 px-2"
                                    onClick={() => addFieldRule(field.id)}
                                  >
                                    <Plus className="mr-1 h-3 w-3" /> Set display rule
                                  </Button>
                                )}
                              </div>

                              {fieldRules.length > 0 && (
                                <div className="space-y-2 border border-indigo-100 dark:border-indigo-900 rounded-lg p-3 bg-indigo-50/20 dark:bg-indigo-950/10">
                                  {fieldRules.map((rule) => (
                                    <div key={rule.id} className="flex flex-col gap-2 md:flex-row md:items-center">
                                      <span className="text-xs font-semibold text-indigo-600">Show if question:</span>
                                      <Select
                                        value={rule.dependsOnFieldId}
                                        onValueChange={(val) => updateFieldRule(rule.id, { dependsOnFieldId: val })}
                                      >
                                        <SelectTrigger className="h-8 text-xs flex-1 border-indigo-200">
                                          <SelectValue placeholder="Select question..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {fields
                                            .filter((f) => f.id !== field.id && f.type !== "page_break")
                                            .map((f) => (
                                              <SelectItem key={f.id} value={f.id}>
                                                {f.label || "(Empty label)"}
                                              </SelectItem>
                                            ))}
                                        </SelectContent>
                                      </Select>

                                      <Select
                                        value={rule.operator}
                                        onValueChange={(val) => updateFieldRule(rule.id, { operator: val })}
                                      >
                                        <SelectTrigger className="h-8 text-xs w-[130px] border-indigo-200">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="equals">Equals</SelectItem>
                                          <SelectItem value="not_equals">Does Not Equal</SelectItem>
                                          <SelectItem value="contains">Contains</SelectItem>
                                          <SelectItem value="filled">Is Answered</SelectItem>
                                        </SelectContent>
                                      </Select>

                                      {rule.operator !== "filled" && (
                                        <Input
                                          className="h-8 text-xs flex-1 border-indigo-200 focus-visible:ring-indigo-500"
                                          placeholder="Compare value..."
                                          value={rule.value}
                                          onChange={(e) => updateFieldRule(rule.id, { value: e.target.value })}
                                        />
                                      )}

                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                        onClick={() => removeFieldRule(rule.id)}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}

            <div className="flex flex-wrap gap-2 pt-4 border-t">
              <Button variant="outline" size="sm" onClick={() => addField("text")} className="hover:bg-violet-50 hover:text-violet-600 transition-colors">
                <Plus className="mr-1 h-3.5 w-3.5" /> Short Text
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("long_text")} className="hover:bg-violet-50 hover:text-violet-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Long Text
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("email")} className="hover:bg-violet-50 hover:text-violet-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Email Address
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("number")} className="hover:bg-violet-50 hover:text-violet-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Number
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("select")} className="hover:bg-violet-50 hover:text-violet-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Dropdown Select
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("multi_select")} className="hover:bg-violet-50 hover:text-violet-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Multi-select
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("rating")} className="hover:bg-violet-50 hover:text-violet-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Stars Rating
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("date")} className="hover:bg-violet-50 hover:text-violet-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Date Picker
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("checkbox")} className="hover:bg-violet-50 hover:text-violet-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Checkbox
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("page_break")} className="hover:bg-purple-50 hover:text-purple-600 border-purple-200 text-purple-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Page Break
              </Button>
              <Button variant="outline" size="sm" onClick={() => addField("signature")} className="hover:bg-purple-50 hover:text-purple-600 border-purple-200 text-purple-600">
                <Plus className="mr-1 h-3.5 w-3.5" /> Signature Pad
              </Button>
            </div>
          </div>
        </div>

        {/* Right Area: Split Live View or Settings Sidebar */}
        <div className="space-y-6">
          {viewMode === "split" ? (
            <div className="sticky top-6 space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Laptop className="h-4 w-4 text-violet-600" /> Device Viewport Frame
                </h3>
                <div className="flex gap-1 bg-muted p-0.5 rounded-lg border">
                  <Button
                    variant={previewDevice === "desktop" ? "secondary" : "ghost"}
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setPreviewDevice("desktop")}
                  >
                    <Laptop className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={previewDevice === "mobile" ? "secondary" : "ghost"}
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setPreviewDevice("mobile")}
                  >
                    <Smartphone className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Premium Viewport Mockup Render Containers */}
              {previewDevice === "mobile" ? (
                /* iPhone 15 style mockup */
                <div className="relative mx-auto w-[320px] border-[10px] border-slate-950 rounded-[42px] bg-slate-950 shadow-2xl overflow-hidden ring-1 ring-slate-900/10 min-h-[560px] transition-all duration-300">
                  {/* Dynamic Island Notch */}
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 w-24 h-5 bg-slate-950 rounded-2xl z-30 flex items-center justify-between px-3">
                    <span className="text-[8px] font-bold text-white font-mono select-none">9:41</span>
                    <div className="w-3.5 h-3.5 rounded-full bg-slate-900" />
                    <div className="flex gap-0.5 items-center">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/40" />
                      <div className="w-1.5 h-1.5 rounded-full bg-white/60" />
                    </div>
                  </div>
                  
                  {/* Phone Speaker */}
                  <div className="absolute top-1 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-slate-900 rounded-full z-30" />
                  
                  {/* Screen contents */}
                  <div className="pt-8 h-[532px] overflow-y-auto bg-slate-50 dark:bg-slate-900 rounded-[30px] overflow-hidden">
                    <div className={cn(
                      "p-4 min-h-full transition-colors duration-300 text-xs",
                      theme === "slate" && "bg-white text-slate-900",
                      theme === "indigo" && "bg-slate-950 text-slate-100",
                      theme === "moss" && "bg-stone-100 text-stone-900",
                      theme === "rose" && "bg-gradient-to-tr from-rose-950 via-slate-900 to-indigo-950 text-rose-50",
                      theme === "breeze" && "bg-gradient-to-br from-blue-950 to-indigo-950 text-blue-50"
                    )}>
                      <div className="space-y-4">
                        <h2 className="text-base font-bold tracking-tight">{title || "Form Title"}</h2>
                        {description && <p className="text-[10px] opacity-80">{description}</p>}
                        <hr className="opacity-15" />

                        <div className="space-y-4 pt-1">
                          {fields.map((f) => {
                            if (f.type === "page_break") {
                              return (
                                <div key={f.id} className="py-2 flex items-center gap-1.5">
                                  <span className="text-[8px] uppercase font-bold tracking-wider opacity-50">Page Split</span>
                                  <div className="h-[1px] bg-foreground/15 flex-1" />
                                </div>
                              );
                            }
                            return (
                              <div key={f.id} className="space-y-1">
                                <label className="text-[10px] font-semibold flex items-center gap-0.5">
                                  {f.label || "Untitled question"}
                                  {f.required && <span className="text-red-500">*</span>}
                                </label>
                                {f.type === "text" && <Input disabled className="h-7 text-[10px] bg-transparent border-foreground/20" placeholder="Short answer" />}
                                {f.type === "long_text" && <Input disabled className="h-10 text-[10px] bg-transparent border-foreground/20" placeholder="Long answer" />}
                                {f.type === "email" && <Input disabled className="h-7 text-[10px] bg-transparent border-foreground/20" placeholder="name@address.com" />}
                                {f.type === "number" && <Input disabled type="number" className="h-7 text-[10px] bg-transparent border-foreground/20" placeholder="0" />}
                                {f.type === "select" && <Input disabled className="h-7 text-[10px] bg-transparent border-foreground/20" placeholder="Choose dropdown..." />}
                                {f.type === "multi_select" && <Input disabled className="h-7 text-[10px] bg-transparent border-foreground/20" placeholder="Select multiple..." />}
                                {f.type === "rating" && (
                                  <div className="flex gap-0.5 text-amber-400">
                                    {[1, 2, 3, 4, 5].map(n => <span key={n} className="text-xs">★</span>)}
                                  </div>
                                )}
                                {f.type === "date" && <Input disabled type="date" className="h-7 text-[10px] bg-transparent border-foreground/20" />}
                                {f.type === "checkbox" && (
                                  <div className="flex items-center gap-1.5 py-0.5">
                                    <div className="w-3.5 h-3.5 rounded border border-foreground/30 flex items-center justify-center text-[8px] font-bold">✓</div>
                                    <span className="text-[9px] opacity-90">Checkbox check</span>
                                  </div>
                                )}
                                {f.type === "signature" && (
                                  <div className="border border-dashed border-foreground/20 rounded p-2 flex flex-col items-center justify-center text-center bg-foreground/5">
                                    <PenTool className="h-3.5 w-3.5 opacity-50 mb-0.5" />
                                    <span className="text-[8px] opacity-50 font-bold">Signature Canvas</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Home Indicator Bar */}
                  <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-24 h-1 bg-white/40 rounded-full z-30" />
                </div>
              ) : (
                /* Safari Desktop Mockup */
                <div className="border border-border/80 shadow-2xl rounded-xl overflow-hidden bg-slate-50 min-h-[500px] w-full transition-all duration-300">
                  {/* Toolbar */}
                  <div className="bg-muted/80 px-4 py-2 border-b flex items-center gap-3 text-xs text-muted-foreground select-none">
                    <div className="flex gap-1.5 shrink-0">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                    </div>
                    <div className="bg-background px-3 py-1 rounded border flex-1 text-center truncate max-w-md mx-auto text-[10px] font-mono text-muted-foreground flex items-center justify-center gap-1">
                      <span className="text-emerald-500 font-bold">🔒</span> sassforms.io/f/{slug || "preview"}
                    </div>
                  </div>

                  {/* Desktop Content */}
                  <div className={cn(
                    "p-6 h-[450px] overflow-y-auto transition-colors duration-300",
                    theme === "slate" && "bg-white text-slate-900",
                    theme === "indigo" && "bg-slate-950 text-slate-100",
                    theme === "moss" && "bg-stone-100 text-stone-900",
                    theme === "rose" && "bg-gradient-to-tr from-rose-950 via-slate-900 to-indigo-950 text-rose-50",
                    theme === "breeze" && "bg-gradient-to-br from-blue-950 to-indigo-950 text-blue-50"
                  )}>
                    <div className="space-y-4">
                      <h2 className="text-xl font-bold tracking-tight">{title || "Form Title"}</h2>
                      {description && <p className="text-xs opacity-80">{description}</p>}
                      <hr className="opacity-20" />

                      <div className="space-y-4 pt-2">
                        {fields.map((f) => {
                          if (f.type === "page_break") {
                            return (
                              <div key={f.id} className="py-2 flex items-center gap-2">
                                <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">Page Break</span>
                                <div className="h-[1px] bg-foreground/20 flex-1" />
                              </div>
                            );
                          }
                          return (
                            <div key={f.id} className="space-y-1">
                              <label className="text-xs font-semibold flex items-center gap-1">
                                {f.label || "Untitled question"}
                                {f.required && <span className="text-red-500">*</span>}
                              </label>
                              {f.type === "text" && <Input disabled className="h-8 bg-transparent border-foreground/20" placeholder="Short answer text" />}
                              {f.type === "long_text" && <Input disabled className="h-14 bg-transparent border-foreground/20" placeholder="Long answer text" />}
                              {f.type === "email" && <Input disabled className="h-8 bg-transparent border-foreground/20" placeholder="email@address.com" />}
                              {f.type === "number" && <Input disabled type="number" className="h-8 bg-transparent border-foreground/20" placeholder="0" />}
                              {f.type === "select" && <Input disabled className="h-8 bg-transparent border-foreground/20" placeholder="Select dropdown choice..." />}
                              {f.type === "multi_select" && <Input disabled className="h-8 bg-transparent border-foreground/20" placeholder="Select multiple choices..." />}
                              {f.type === "rating" && (
                                <div className="flex gap-1 text-amber-400 py-1">
                                  {[1, 2, 3, 4, 5].map(n => <span key={n} className="text-lg">★</span>)}
                                </div>
                              )}
                              {f.type === "date" && <Input disabled type="date" className="h-8 bg-transparent border-foreground/20" />}
                              {f.type === "checkbox" && (
                                <div className="flex items-center gap-2 py-1">
                                  <div className="w-4 h-4 rounded border border-foreground/30 flex items-center justify-center text-[10px] font-bold">✓</div>
                                  <span className="text-[11px] opacity-95">Accept response validation checkbox</span>
                                </div>
                              )}
                              {f.type === "signature" && (
                                <div className="border border-dashed border-foreground/30 rounded-lg p-4 flex flex-col items-center justify-center text-center bg-foreground/5 gap-1">
                                  <PenTool className="h-5 w-5 opacity-60" />
                                  <span className="text-[10px] opacity-65 font-medium">Visual Signature Draw Area</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Sidebar settings settings */
            <Card className="border border-border/80 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings2 className="h-4.5 w-4.5" /> Form Parameters
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-muted-foreground uppercase">Visibility Mode</Label>
                  <Select value={visibility} onValueChange={(v: any) => setVisibility(v)}>
                    <SelectTrigger className="focus:ring-violet-500">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="private">Private (Only You)</SelectItem>
                      <SelectItem value="unlisted">Unlisted (Direct Link)</SelectItem>
                      <SelectItem value="public">Public (Explore/Gallery)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-[10px] text-muted-foreground">
                    {visibility === "public" && "Visible in explore directories and submissions catalog."}
                    {visibility === "unlisted" && "Hidden from explore, but anyone with link can submit."}
                    {visibility === "private" && "Closed to the public. Accessible only by you."}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold text-muted-foreground uppercase">Custom Link (Slug)</Label>
                  <div className="flex gap-1.5">
                    <span className="text-xs text-muted-foreground self-center">/f/</span>
                    <Input
                      className="h-8 text-xs font-mono focus-visible:ring-violet-500"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""))}
                      placeholder="slug-link"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold text-muted-foreground uppercase">Theme style</Label>
                  <Select value={theme} onValueChange={setTheme}>
                    <SelectTrigger className="focus:ring-violet-500">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="slate">Slate (Clean Light)</SelectItem>
                      <SelectItem value="indigo">Midnight Indigo (Dark)</SelectItem>
                      <SelectItem value="moss">Forest Moss (Green)</SelectItem>
                      <SelectItem value="rose">Sunset Rose (Warm Gradient)</SelectItem>
                      <SelectItem value="breeze">Ocean Breeze (Cool Blue)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between border-t pt-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-muted-foreground uppercase">Status</Label>
                    <p className="text-[10px] text-muted-foreground">
                      {isPublished ? "Open for Submissions" : "Closed Draft"}
                    </p>
                  </div>
                  <Switch checked={isPublished} onCheckedChange={setIsPublished} />
                </div>

                <div className="space-y-2 border-t pt-4">
                  <Label className="flex items-center gap-1 text-xs font-bold text-muted-foreground uppercase">
                    <Calendar className="h-3.5 w-3.5" /> Expiration Gates
                  </Label>
                  <Input
                    type="datetime-local"
                    className="h-8 text-xs focus-visible:ring-violet-500"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Leave blank to keep open indefinitely.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1 text-xs font-bold text-muted-foreground uppercase">
                    <Hash className="h-3.5 w-3.5" /> Submissions limit
                  </Label>
                  <Input
                    type="number"
                    className="h-8 text-xs focus-visible:ring-violet-500"
                    placeholder="Unlimited"
                    value={responseLimit}
                    onChange={(e) => setResponseLimit(e.target.value === "" ? "" : Number(e.target.value))}
                  />
                </div>

                <div className="space-y-2 border-t pt-4">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-1 text-xs font-bold text-muted-foreground uppercase">
                      <Lock className="h-3.5 w-3.5" /> Password Protected
                    </Label>
                    <Switch
                      checked={password !== ""}
                      onCheckedChange={(checked) => setPassword(checked ? "password123" : "")}
                    />
                  </div>
                  {password !== "" && (
                    <Input
                      type="text"
                      className="h-8 text-xs mt-2 focus-visible:ring-violet-500"
                      placeholder="Enter password..."
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  )}
                </div>

                <div className="space-y-2 border-t pt-4">
                  <Label className="flex items-center gap-1 text-xs font-bold text-muted-foreground uppercase">
                    <Code className="h-3.5 w-3.5" /> Webhook Dispatcher
                  </Label>
                  <Input
                    type="url"
                    className="h-8 text-xs focus-visible:ring-violet-500"
                    placeholder="https://yourserver.com/webhook"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Sends a JSON POST payload on every new submission.
                  </p>
                </div>

                {isPublished && (
                  <div className="pt-4 border-t space-y-4">
                    <Label className="text-xs font-bold text-muted-foreground uppercase">Share Form Link</Label>
                    <div className="flex gap-2">
                      <Input readOnly value={formUrl} className="text-xs" />
                      <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => {
                        navigator.clipboard.writeText(formUrl);
                        toast.success("Link copied!");
                      }}>
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="space-y-2 border rounded-md p-3 bg-muted/20">
                      <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                        <QrCode className="h-4 w-4" /> QR Code Share
                      </div>
                      <div className="flex flex-col items-center justify-center p-2 bg-white rounded-md border">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(formUrl)}`}
                          alt="Form QR Code"
                          className="h-28 w-28 object-contain"
                        />
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full text-xs h-8"
                        onClick={async () => {
                          const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(formUrl)}`;
                          try {
                            const res = await fetch(qrUrl);
                            const blob = await res.blob();
                            const blobUrl = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = blobUrl;
                            a.download = `${slug}-qr-code.png`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            URL.revokeObjectURL(blobUrl);
                            toast.success("QR Code downloaded!");
                          } catch (err) {
                            window.open(qrUrl, "_blank");
                          }
                        }}
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" /> Download QR
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
