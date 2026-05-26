import { api } from "~/trpc/server";
export const dynamic = "force-dynamic";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";
import Link from "next/link";
import { Compass, ExternalLink, MessageSquare, ArrowLeft } from "lucide-react";

export default async function ExplorePage() {
  const publicForms = await api.forms.listPublic.query();

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/10 via-background to-background py-16 px-4">
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#80808006_1px,transparent_1px),linear-gradient(to_bottom,#80808006_1px,transparent_1px)] bg-[size:15px_26px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_80%,transparent_100%)]" />
      
      <div className="container mx-auto max-w-6xl space-y-12">
        {/* Back navigation */}
        <div className="flex items-center">
          <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
            <Link href="/" className="flex items-center gap-1.5">
              <ArrowLeft className="h-4 w-4" /> Back to Home
            </Link>
          </Button>
        </div>

        {/* Page Header */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-indigo-500/10 text-indigo-500 mb-2">
            <Compass className="h-8 w-8" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/80">
            Explore public forms
          </h1>
          <p className="text-lg text-muted-foreground">
            Discover community-created templates, templates gallery, and questionnaires. Fill out forms and submit feedback.
          </p>
        </div>

        {/* Public forms grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {publicForms.map((form: any) => (
            <Card
              key={form.id}
              className="group relative flex flex-col justify-between border-border/60 bg-card/60 backdrop-blur-sm shadow-sm transition-all duration-300 hover:border-indigo-500/30 hover:shadow-indigo-500/5 hover:shadow-lg rounded-2xl"
            >
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-3">
                  <Badge variant="outline" className="text-[10px] uppercase font-bold text-indigo-500 border-indigo-500/20 bg-indigo-500/5">
                    Community
                  </Badge>
                  {form.theme && (
                    <Badge variant="outline" className="text-[10px] capitalize font-medium">
                      Theme: {form.theme}
                    </Badge>
                  )}
                </div>
                <CardTitle className="line-clamp-1 group-hover:text-indigo-500 transition-colors text-lg font-bold">
                  {form.title}
                </CardTitle>
                <CardDescription className="line-clamp-2 h-10 text-xs leading-relaxed mt-2">
                  {form.description || "No description provided for this public form."}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="pb-6">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-semibold">
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-500" />
                  <span>{(form.fields as any[]).length} questions configure</span>
                </div>
              </CardContent>

              <CardFooter className="border-t border-border/40 bg-muted/10 p-4 rounded-b-2xl">
                <Button asChild className="w-full h-9 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/10 shadow-md transition-all group-hover:translate-y-[-1px]">
                  <Link href={`/f/${form.slug}`} target="_blank" className="flex items-center justify-center gap-1.5">
                    View & Fill Form <ExternalLink className="h-3 w-3" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}

          {publicForms.length === 0 && (
            <div className="col-span-full py-24 text-center border rounded-2xl border-dashed border-border/80 bg-card/20 backdrop-blur-sm">
              <Compass className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-bold">No public forms yet</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                Be the first to publish a public form and share it with the world!
              </p>
              <Button asChild className="mt-6 h-9 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white">
                <Link href="/dashboard">Create a Form</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
