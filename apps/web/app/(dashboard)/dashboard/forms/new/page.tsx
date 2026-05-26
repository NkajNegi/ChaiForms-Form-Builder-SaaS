"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/client";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "~/components/ui/card";
import { Label } from "~/components/ui/label";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function NewFormPage() {
  const router = useRouter();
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createForm.mutate({ title, description });
  };

  return (
    <div className="mx-auto max-w-2xl pt-10">
      <Card>
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle className="text-2xl">Create New Form</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Form Title</Label>
              <Input
                id="title"
                placeholder="e.g., Customer Feedback"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Briefly describe what this form is for..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button variant="outline" type="button" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={createForm.isPending}>
              {createForm.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Form
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
