import Link from "next/link";
import { Button } from "~/components/ui/button";
import { CheckCircle2, ArrowRight, Layers, Share2, BarChart3, ShieldCheck, Sparkles, QrCode, Sliders, Lock } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground selection:bg-primary/20">
      {/* Sticky Premium Glassmorphism Navbar */}
      <header className="sticky top-0 z-50 px-4 lg:px-8 h-16 flex items-center border-b border-border/40 bg-background/75 backdrop-blur-md transition-all">
        <Link className="flex items-center justify-center gap-2.5 group" href="/">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-indigo-500/20 shadow-md transition-transform group-hover:scale-105">
            <span className="text-white font-extrabold text-lg">F</span>
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground via-foreground/90 to-foreground/75">
            FormBuilder<span className="text-indigo-500 font-bold">.</span>
          </span>
        </Link>
        <nav className="ml-auto flex items-center gap-6 md:gap-8">
          <Link className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" href="/explore">
            Explore
          </Link>
          <Link className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" href="/pricing">
            Pricing
          </Link>
          <Button asChild size="sm" variant="ghost">
            <Link href="/dashboard" className="text-sm font-medium">
              Sign In
            </Link>
          </Button>
          <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20 shadow-md">
            <Link href="/dashboard" className="text-sm font-medium">
              Go to Dashboard
            </Link>
          </Button>
        </nav>
      </header>

      <main className="flex-1">
        {/* Modern Hero Section with Radial Glows */}
        <section className="relative w-full py-20 md:py-32 overflow-hidden border-b border-border/30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/10 via-background to-background">
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
          <div className="container px-4 md:px-6 mx-auto relative">
            <div className="flex flex-col items-center space-y-6 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-500 backdrop-blur-md mb-2">
                <Sparkles className="h-3 w-3" />
                <span>Next-Gen SaaS Form Builder</span>
              </div>
              <div className="space-y-4 max-w-3xl">
                <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/80 leading-none">
                  Build Dynamic Forms <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
                    Without Code Limits
                  </span>
                </h1>
                <p className="mx-auto max-w-[700px] text-muted-foreground text-base sm:text-lg md:text-xl">
                  Create fully customizable, type-safe forms with custom slugs, password gateways, expiry dates, and responsive display logic. Powered by tRPC and Zod.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-4 w-full justify-center max-w-sm sm:max-w-none">
                <Button asChild size="lg" className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/25 shadow-lg h-12 px-8 rounded-xl text-sm font-semibold transition-all hover:translate-y-[-1px]">
                  <Link href="/dashboard">
                    Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild className="h-12 px-8 rounded-xl text-sm font-semibold border-border/80 hover:bg-muted/50 transition-colors">
                  <Link href="/explore">Explore Public Gallery</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Dynamic Interactive Features Grid */}
        <section className="w-full py-16 md:py-24">
          <div className="container px-4 md:px-6 mx-auto">
            <div className="text-center space-y-3 mb-16 max-w-2xl mx-auto">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Packed with SaaS Power Features</h2>
              <p className="text-muted-foreground text-sm sm:text-base">
                Everything you need to create responsive, secure, and beautiful forms with instant analytics.
              </p>
            </div>
            
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
              {/* Feature 1 */}
              <div className="group relative flex flex-col justify-between p-6 border border-border/60 rounded-2xl bg-card shadow-sm transition-all hover:shadow-indigo-500/5 hover:border-indigo-500/20 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500 group-hover:bg-indigo-500 group-hover:text-white transition-all">
                    <Layers className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold group-hover:text-indigo-500 transition-colors">Dynamic Validations</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Choose from 8 distinct question types, customizable checkboxes, and enforce regex patterns or min/max parameters type-safely.
                  </p>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="group relative flex flex-col justify-between p-6 border border-border/60 rounded-2xl bg-card shadow-sm transition-all hover:shadow-violet-500/5 hover:border-violet-500/20 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500 group-hover:bg-violet-500 group-hover:text-white transition-all">
                    <Sliders className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold group-hover:text-violet-500 transition-colors">Display & Branch Logic</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Create intelligent conditional branches. Show or hide questions dynamically based on answers supplied by the respondent.
                  </p>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="group relative flex flex-col justify-between p-6 border border-border/60 rounded-2xl bg-card shadow-sm transition-all hover:shadow-pink-500/5 hover:border-pink-500/20 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-500 group-hover:bg-pink-500 group-hover:text-white transition-all">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold group-hover:text-pink-500 transition-colors">Password Gates</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Protect forms containing sensitive details with access credentials. Restrict public viewing to authenticated entries.
                  </p>
                </div>
              </div>

              {/* Feature 4 */}
              <div className="group relative flex flex-col justify-between p-6 border border-border/60 rounded-2xl bg-card shadow-sm transition-all hover:shadow-amber-500/5 hover:border-amber-500/20 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 group-hover:bg-amber-500 group-hover:text-white transition-all">
                    <QrCode className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold group-hover:text-amber-500 transition-colors">QR Code Sharing</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Share links via printable QR Codes instantly generated in the editor dashboard. Download vectors for physical placements.
                  </p>
                </div>
              </div>

              {/* Feature 5 */}
              <div className="group relative flex flex-col justify-between p-6 border border-border/60 rounded-2xl bg-card shadow-sm transition-all hover:shadow-emerald-500/5 hover:border-emerald-500/20 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                    <Share2 className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold group-hover:text-emerald-500 transition-colors">Visibility Modes</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Toggle forms between Private, Public (featured in explores), and Unlisted (accessible only via direct link share).
                  </p>
                </div>
              </div>

              {/* Feature 6 */}
              <div className="group relative flex flex-col justify-between p-6 border border-border/60 rounded-2xl bg-card shadow-sm transition-all hover:shadow-blue-500/5 hover:border-blue-500/20 hover:shadow-md">
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-all">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold group-hover:text-blue-500 transition-colors">Real-time Analytics</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Track daily submissions count, analyze dynamic ratings breakdowns, and filter/paginate individual CSV exports instantly.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 py-8 px-4 lg:px-8 bg-muted/20">
        <div className="container mx-auto flex flex-col sm:flex-row items-center gap-4 text-sm text-muted-foreground">
          <p>© 2026 FormBuilder SaaS Inc. All rights reserved.</p>
          <nav className="sm:ml-auto flex gap-6">
            <Link className="hover:text-foreground transition-colors" href="#">
              Terms of Service
            </Link>
            <Link className="hover:text-foreground transition-colors" href="#">
              Privacy Policy
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
