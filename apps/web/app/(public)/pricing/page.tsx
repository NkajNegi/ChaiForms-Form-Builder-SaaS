import { Check } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "~/components/ui/card";
import Link from "next/link";

export default function PricingPage() {
  const tiers = [
    {
      name: "Starter",
      price: "Free",
      description: "Perfect for individuals and small side projects.",
      features: ["Unlimited Forms", "Up to 100 Responses/mo", "Public & Unlisted Forms", "Basic Analytics", "Standard Templates"],
      buttonText: "Get Started Free",
      href: "/dashboard",
      popular: false,
    },
    {
      name: "Pro",
      price: "$29",
      period: "/month",
      description: "Ideal for growing businesses and power creators.",
      features: ["Unlimited Forms", "Unlimited Responses", "Custom Slugs & Themes", "Advanced Analytics", "CSV Export", "Display Logic & Branching", "Password Protection Gate"],
      buttonText: "Upgrade to Pro",
      href: "/dashboard",
      popular: true,
    },
    {
      name: "Enterprise",
      price: "Custom",
      description: "Advanced controls and priority compliance for teams.",
      features: ["SSO & SAML Auth", "Priority Support", "Custom Branding", "Rest API Access", "Dedicated Account Manager", "Custom SLA Commitments"],
      buttonText: "Contact Sales",
      href: "mailto:sales@formbuilder.com",
      popular: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/10 via-background to-background py-20 px-4 md:py-28">
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#80808007_1px,transparent_1px),linear-gradient(to_bottom,#80808007_1px,transparent_1px)] bg-[size:16px_28px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_80%,transparent_100%)]" />
      
      <div className="container mx-auto max-w-6xl">
        <div className="text-center space-y-4 mb-20 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-0.5 text-[11px] font-bold text-indigo-500 uppercase tracking-wider">
            Pricing Plans
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/80">
            Simple, transparent pricing
          </h1>
          <p className="text-lg text-muted-foreground">
            No credit card required. Choose the plan that best fits your workspace.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 items-stretch">
          {tiers.map((tier) => (
            <Card
              key={tier.name}
              className={`relative flex flex-col justify-between transition-all duration-300 rounded-2xl border bg-card/60 backdrop-blur-sm ${
                tier.popular
                  ? "border-indigo-500 shadow-xl ring-1 ring-indigo-500/20 shadow-indigo-500/10 lg:scale-[1.03]"
                  : "border-border/60 hover:border-border hover:shadow-md"
              }`}
            >
              {tier.popular && (
                <div className="absolute top-0 right-1/2 translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-1 text-[11px] font-extrabold text-white uppercase tracking-wider shadow-md">
                  Most Popular
                </div>
              )}
              <CardHeader className="pt-8">
                <CardTitle className="text-xl font-bold">{tier.name}</CardTitle>
                <div className="flex items-baseline gap-1 mt-4">
                  <span className="text-5xl font-extrabold tracking-tight">{tier.price}</span>
                  {tier.period && (
                    <span className="text-sm font-semibold text-muted-foreground">{tier.period}</span>
                  )}
                </div>
                <CardDescription className="mt-4 text-sm leading-relaxed min-h-[40px]">
                  {tier.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 pt-4 pb-8">
                <ul className="space-y-4 text-sm font-medium">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3">
                      <div className="h-5 w-5 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-500 shrink-0 mt-0.5">
                        <Check className="h-3 w-3" />
                      </div>
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter className="pb-8 pt-4">
                <Button
                  asChild
                  className={`w-full h-11 rounded-xl text-sm font-semibold transition-all ${
                    tier.popular
                      ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20 shadow-lg hover:translate-y-[-1px]"
                      : "border-border/80 hover:bg-muted/50"
                  }`}
                  variant={tier.popular ? "default" : "outline"}
                >
                  <Link href={tier.href}>{tier.buttonText}</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
