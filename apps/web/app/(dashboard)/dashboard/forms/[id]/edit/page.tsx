"use client";

import { use, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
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
} from "lucide-react";
import { FormField, FieldType } from "@repo/services/forms/schema";

export default function EditFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  
  const { data: form, isLoading } = api.forms.getById.useQuery({ id });
  const updateForm = api.forms.update.useMutation({
    onSuccess: () => {
      toast.success("Form updated successfully!");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update form");
    },
  });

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

  useEffect(() => {
    if (form) {
      setFields(form.fields as FormField[]);
      setTitle(form.title);
      setDescription(form.description || "");
      setVisibility(form.visibility as any);
      setIsPublished(form.isPublished);
      setTheme(form.theme || "slate");
      setSlug(form.slug);
      setPassword(form.password || "");
      setExpiresAt(form.expiresAt ? new Date(form.expiresAt).toISOString().slice(0, 16) : "");
      setResponseLimit(form.responseLimit || "");
      setConditionalRules((form.conditionalRules as any[]) || []);
    }
  }, [form]);

  const addField = (type: FieldType) => {
    const newField: FormField = {
      id: crypto.randomUUID(),
      type,
      label: `New ${type} field`,
      required: false,
    };
    setFields([...fields, newField]);
  };

  const removeField = (fieldId: string) => {
    setFields(fields.filter((f) => f.id !== fieldId));
    // Clean up rules referencing or owned by this field
    setConditionalRules(conditionalRules.filter((r) => r.fieldId !== fieldId && r.dependsOnFieldId !== fieldId));
  };

  const updateField = (fieldId: string, updates: Partial<FormField>) => {
    setFields(fields.map((f) => (f.id === fieldId ? { ...f, ...updates } : f)));
  };

  const handleSave = () => {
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
      },
    });
  };

  // Conditional Logic helpers
  const getFieldRules = (fieldId: string) => {
    return conditionalRules.filter((r) => r.fieldId === fieldId);
  };

  const addFieldRule = (fieldId: string) => {
    const dependCandidates = fields.filter((f) => f.id !== fieldId);
    if (dependCandidates.length === 0) {
      toast.error("You need at least one other field to set display logic.");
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
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!form) return <div>Form not found</div>;

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-20">
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Form Builder</h1>
            <p className="text-muted-foreground">Customize your form questions and settings.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" asChild>
            <Link href={`/dashboard/forms/${id}/preview`} target="_blank">
              <Eye className="mr-2 h-4 w-4" /> Preview
            </Link>
          </Button>
          <Button onClick={handleSave} disabled={updateForm.isPending}>
            {updateForm.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        {/* Main Builder Area */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Form Header</CardTitle>
              <CardDescription>Main title and description for respondents.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc">Description</Label>
                <Input id="desc" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Questions</h3>
            {fields.map((field, index) => {
              const fieldRules = getFieldRules(field.id);
              return (
                <Card key={field.id} className="relative group">
                  <CardContent className="p-6">
                    <div className="flex gap-4">
                      <div className="mt-2 text-muted-foreground cursor-grab">
                        <GripVertical className="h-5 w-5" />
                      </div>
                      <div className="flex-1 space-y-4">
                        <div className="flex items-center justify-between gap-4">
                          <Input
                            className="text-lg font-medium border-none px-0 focus-visible:ring-0"
                            value={field.label}
                            onChange={(e) => updateField(field.id, { label: e.target.value })}
                            placeholder="Type your question here..."
                          />
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="capitalize">
                              {field.type}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => removeField(field.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-6 text-sm">
                          <div className="flex items-center gap-2">
                            <Switch
                              id={`req-${field.id}`}
                              checked={field.required}
                              onCheckedChange={(checked) => updateField(field.id, { required: checked })}
                            />
                            <Label htmlFor={`req-${field.id}`}>Required</Label>
                          </div>
                        </div>

                        {(field.type === "select" || field.type === "multi_select") && (
                          <div className="space-y-3 pt-2 border-t">
                            <Label className="text-xs font-semibold uppercase text-muted-foreground">Options</Label>
                            <div className="grid gap-2">
                              {(field.options || []).map((opt: any, optIndex: number) => (
                                <div key={optIndex} className="flex gap-2">
                                  <Input
                                    size={1}
                                    className="h-8"
                                    value={opt.label}
                                    onChange={(e) => {
                                      const newOpts = [...(field.options || [])];
                                      newOpts[optIndex] = { label: e.target.value, value: e.target.value.toLowerCase() };
                                      updateField(field.id, { options: newOpts });
                                    }}
                                  />
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive"
                                    onClick={() => {
                                      const newOpts = (field.options || []).filter((_: any, i: number) => i !== optIndex);
                                      updateField(field.id, { options: newOpts });
                                    }}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              ))}
                              <Button
                                variant="outline"
                                size="sm"
                                className="w-fit h-8"
                                onClick={() => {
                                  const newOpts = [...(field.options || []), { label: "New Option", value: "new-option" }];
                                  updateField(field.id, { options: newOpts });
                                }}
                              >
                                <Plus className="mr-2 h-3 w-3" /> Add Option
                              </Button>
                            </div>
                          </div>
                        )}

                        {field.type === "checkbox" && (
                          <div className="space-y-2 pt-2 border-t">
                            <Label className="text-xs font-semibold uppercase text-muted-foreground">Checkbox Text</Label>
                            <Input
                              placeholder="e.g., I agree to the privacy policy"
                              value={(field as any).checkboxLabel || ""}
                              onChange={(e) => updateField(field.id, { checkboxLabel: e.target.value } as any)}
                            />
                          </div>
                        )}

                        {["text", "long_text", "email", "number", "rating"].includes(field.type) && (
                          <div className="space-y-3 pt-2 border-t">
                            <Label className="text-xs font-semibold uppercase text-muted-foreground">Validations</Label>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <Label className="text-[11px] text-muted-foreground font-semibold">
                                  {["number", "rating"].includes(field.type) ? "Min Value" : "Min Length"}
                                </Label>
                                <Input
                                  type="number"
                                  size={1}
                                  className="h-8"
                                  placeholder="None"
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
                                <Label className="text-[11px] text-muted-foreground font-semibold">
                                  {["number", "rating"].includes(field.type) ? "Max Value" : "Max Length"}
                                </Label>
                                <Input
                                  type="number"
                                  size={1}
                                  className="h-8"
                                  placeholder="None"
                                  value={field.validations?.max ?? ""}
                                  onChange={(e) => {
                                    const val = e.target.value === "" ? undefined : Number(e.target.value);
                                    updateField(field.id, {
                                      validations: { ...field.validations, max: val },
                                    });
                                  }}
                                />
                              </div>

                              {["text", "long_text", "email"].includes(field.type) && (
                                <div className="col-span-2 space-y-1">
                                  <Label className="text-[11px] text-muted-foreground font-semibold">Regex Pattern</Label>
                                  <Input
                                    className="h-8 font-mono text-xs"
                                    placeholder="e.g. ^[A-Z]{3}$"
                                    value={field.validations?.pattern || ""}
                                    onChange={(e) => {
                                      const val = e.target.value === "" ? undefined : e.target.value;
                                      updateField(field.id, {
                                        validations: { ...field.validations, pattern: val },
                                      });
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Display Logic Section (Conditional Rules) */}
                        <div className="space-y-3 pt-2 border-t">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1.5">
                              <Sparkles className="h-3.5 w-3.5 text-indigo-500" /> Display Logic
                            </Label>
                            {fieldRules.length === 0 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs text-indigo-500 hover:text-indigo-600"
                                onClick={() => addFieldRule(field.id)}
                              >
                                <Plus className="mr-1 h-3 w-3" /> Add display condition
                              </Button>
                            )}
                          </div>

                          {fieldRules.length > 0 && (
                            <div className="space-y-2 border rounded-md p-3 bg-indigo-500/5">
                              {fieldRules.map((rule) => (
                                <div key={rule.id} className="flex flex-col gap-2 md:flex-row md:items-center">
                                  <span className="text-xs font-medium text-muted-foreground">Show if:</span>
                                  <Select
                                    value={rule.dependsOnFieldId}
                                    onValueChange={(val) => updateFieldRule(rule.id, { dependsOnFieldId: val })}
                                  >
                                    <SelectTrigger className="h-8 text-xs flex-1">
                                      <SelectValue placeholder="Select Question" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {fields
                                        .filter((f) => f.id !== field.id)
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
                                    <SelectTrigger className="h-8 text-xs w-[130px]">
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
                                      className="h-8 text-xs flex-1"
                                      placeholder="Value to compare"
                                      value={rule.value}
                                      onChange={(e) => updateFieldRule(rule.id, { value: e.target.value })}
                                    />
                                  )}

                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive ml-auto md:ml-0"
                                    onClick={() => removeFieldRule(rule.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              ))}
                              <Button
                                variant="outline"
                                size="sm"
                                className="w-fit h-7 text-xs"
                                onClick={() => addFieldRule(field.id)}
                              >
                                <Plus className="mr-1 h-3.5 w-3.5" /> Add another condition (AND)
                              </Button>
                            </div>
                          )}
                        </div>

                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            <div className="flex flex-wrap gap-2 pt-4">
              <Button variant="secondary" size="sm" onClick={() => addField("text")}>
                <Plus className="mr-2 h-4 w-4" /> Short Text
              </Button>
              <Button variant="secondary" size="sm" onClick={() => addField("long_text")}>
                <Plus className="mr-2 h-4 w-4" /> Long Text
              </Button>
              <Button variant="secondary" size="sm" onClick={() => addField("email")}>
                <Plus className="mr-2 h-4 w-4" /> Email
              </Button>
              <Button variant="secondary" size="sm" onClick={() => addField("number")}>
                <Plus className="mr-2 h-4 w-4" /> Number
              </Button>
              <Button variant="secondary" size="sm" onClick={() => addField("select")}>
                <Plus className="mr-2 h-4 w-4" /> Single Select
              </Button>
              <Button variant="secondary" size="sm" onClick={() => addField("multi_select")}>
                <Plus className="mr-2 h-4 w-4" /> Multi Select
              </Button>
              <Button variant="secondary" size="sm" onClick={() => addField("rating")}>
                <Plus className="mr-2 h-4 w-4" /> Rating
              </Button>
              <Button variant="secondary" size="sm" onClick={() => addField("date")}>
                <Plus className="mr-2 h-4 w-4" /> Date
              </Button>
              <Button variant="secondary" size="sm" onClick={() => addField("checkbox")}>
                <Plus className="mr-2 h-4 w-4" /> Checkbox
              </Button>
            </div>
          </div>
        </div>

        {/* Sidebar Settings */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings2 className="h-5 w-5" /> Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Visibility</Label>
                <Select value={visibility} onValueChange={(v: any) => setVisibility(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="private">Private (Only You)</SelectItem>
                    <SelectItem value="unlisted">Unlisted (Direct Link)</SelectItem>
                    <SelectItem value="public">Public (Gallery)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[10px] text-muted-foreground">
                  {visibility === "public" && "Anyone can find and fill this form."}
                  {visibility === "unlisted" && "Hidden from gallery, but accessible via link."}
                  {visibility === "private" && "Only you can see this form."}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Custom Link (Slug)</Label>
                <div className="flex gap-1.5">
                  <span className="text-xs text-muted-foreground self-center">/f/</span>
                  <Input
                    className="h-8 text-xs font-mono"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""))}
                    placeholder="custom-slug"
                  />
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Alphanumeric, hyphens, and underscores only.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Theme</Label>
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger>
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
                <p className="text-[10px] text-muted-foreground">
                  Choose the visual style and colors for your form.
                </p>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Status</Label>
                  <p className="text-[10px] text-muted-foreground">
                    {isPublished ? "Accepting responses" : "Currently closed"}
                  </p>
                </div>
                <Switch checked={isPublished} onCheckedChange={setIsPublished} />
              </div>

              <div className="space-y-2 border-t pt-4">
                <Label className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" /> Expiry Date
                </Label>
                <Input
                  type="datetime-local"
                  className="h-8 text-xs"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
                <p className="text-[10px] text-muted-foreground">
                  Leave blank to never expire.
                </p>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground" /> Response Limit
                </Label>
                <Input
                  type="number"
                  className="h-8 text-xs"
                  placeholder="Unlimited"
                  value={responseLimit}
                  onChange={(e) => setResponseLimit(e.target.value === "" ? "" : Number(e.target.value))}
                />
                <p className="text-[10px] text-muted-foreground">
                  Stop accepting submissions after limit is reached.
                </p>
              </div>

              <div className="space-y-2 border-t pt-4">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" /> Password Gate
                  </Label>
                  <Switch
                    checked={password !== ""}
                    onCheckedChange={(checked) => setPassword(checked ? "password123" : "")}
                  />
                </div>
                {password !== "" && (
                  <Input
                    type="text"
                    className="h-8 text-xs mt-2"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                )}
                <p className="text-[10px] text-muted-foreground">
                  Restricts access to respondents with this password.
                </p>
              </div>

              {isPublished && (
                <div className="pt-4 border-t space-y-4">
                  <Label>Share Link</Label>
                  <div className="flex gap-2">
                    <Input readOnly value={`${window.location.origin}/f/${slug}`} className="text-xs" />
                    <Button size="icon" variant="outline" onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/f/${slug}`);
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
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`${window.location.origin}/f/${slug}`)}`}
                        alt="Form QR Code"
                        className="h-28 w-28 object-contain"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs h-8"
                      onClick={async () => {
                        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`${window.location.origin}/f/${slug}`)}`;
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
        </div>
      </div>
    </div>
  );
}

function Badge({ children, variant, className }: any) {
  const styles = variant === "default" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${styles} ${className}`}>
      {children}
    </span>
  );
}
