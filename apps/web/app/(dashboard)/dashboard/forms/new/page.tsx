"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "~/components/ui/card";
import { Label } from "~/components/ui/label";
import { toast } from "sonner";
import { Loader2, FilePlus, Mail, Calendar, MessageSquare, Layers, Sparkles } from "lucide-react";
import { cn } from "~/lib/utils";

const TEMPLATES = [
  {
    id: "blank",
    title: "Blank Form",
    description: "Start from scratch and build your custom form layout.",
    icon: FilePlus,
    color: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  },
  {
    id: "contact_us",
    title: "Contact Us",
    description: "Pre-configured with Name, Email, and Message fields.",
    icon: Mail,
    color: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900",
  },
  {
    id: "rsvp",
    title: "Event RSVP",
    description: "Accept registrations, attendance choices, and dietary constraints.",
    icon: Calendar,
    color: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900",
  },
  {
    id: "feedback",
    title: "Customer Feedback",
    description: "Gather ratings and open-ended satisfaction responses.",
    icon: MessageSquare,
    color: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900",
  },
  {
    id: "multi_page_survey",
    title: "Multi-Page Wizard",
    description: "Hackathon Special: Typeform-style pages with canvas Signature drawing.",
    icon: Layers,
    color: "bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-900",
  },
];

export default function NewFormPage() {
  const router = useRouter();
  const [selectedTemplate, setSelectedTemplate] = useState("blank");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const createForm = api.forms.create.useMutation({
    onSuccess: (form: any) => {
      toast.success("Form created successfully!");
      router.push(`/dashboard/forms/${form.id}/edit`);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to create form");
    },
  });

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    
    // Set auto-titles to help the user
    const selected = TEMPLATES.find(t => t.id === templateId);
    if (selected && selected.id !== "blank") {
      setTitle(selected.title);
      setDescription(selected.description);
    } else {
      setTitle("");
      setDescription("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createForm.mutate({
      title: title || "Untitled Form",
      description,
      templateId: selectedTemplate === "blank" ? undefined : selectedTemplate,
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
          Create a New Form
        </h1>
        <p className="text-muted-foreground mt-2">
          Start from scratch or select one of our prebuilt, optimized templates to get up and running instantly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {TEMPLATES.map((tpl) => {
          const Icon = tpl.icon;
          const isSelected = selectedTemplate === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleTemplateSelect(tpl.id)}
              className={cn(
                "flex flex-col text-left p-4 rounded-xl border-2 transition-all duration-300 relative group overflow-hidden bg-card hover:shadow-lg",
                isSelected 
                  ? "border-violet-600 ring-2 ring-violet-500/20 scale-[1.02]" 
                  : "border-border hover:border-violet-300"
              )}
            >
              {tpl.id === "multi_page_survey" && (
                <div className="absolute top-0 right-0 bg-violet-600 text-[10px] text-white px-2 py-0.5 rounded-bl-lg font-semibold flex items-center gap-0.5">
                  <Sparkles className="h-2.5 w-2.5" /> PRO
                </div>
              )}
              <div className={cn("p-2.5 rounded-lg w-fit mb-4 border transition-colors", tpl.color)}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm text-foreground mb-1 group-hover:text-violet-600 transition-colors">
                {tpl.title}
              </h3>
              <p className="text-[12px] text-muted-foreground line-clamp-3 leading-relaxed">
                {tpl.description}
              </p>
            </button>
          );
        })}
      </div>

      <Card className="border border-border/80 shadow-md">
        <form onSubmit={handleSubmit}>
          <CardHeader className="pb-4">
            <CardTitle className="text-xl flex items-center gap-2">
              Form Details
            </CardTitle>
            <CardDescription>
              Configure the metadata for your form. You can modify these settings anytime.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Form Title</Label>
              <Input
                id="title"
                placeholder="e.g., Customer Feedback Survey"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="focus-visible:ring-violet-500"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Describe the purpose of this form for respondents..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="focus-visible:ring-violet-500 resize-none"
                rows={3}
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-between border-t border-border/60 pt-6">
            <Button variant="outline" type="button" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="bg-violet-600 hover:bg-violet-700 text-white font-semibold"
              disabled={createForm.isPending}
            >
              {createForm.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Form
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
