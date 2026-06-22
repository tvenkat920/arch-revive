import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Code2, GitBranch, ShieldCheck, Sparkles } from "lucide-react";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LegacyForge — AI-Powered Java Modernization" },
      {
        name: "description",
        content:
          "Modernize legacy Java, JSP, and Servlets into Spring Boot and React with AI. Refactor, test, and document in minutes.",
      },
      { property: "og:title", content: "LegacyForge — AI-Powered Java Modernization" },
      {
        property: "og:description",
        content:
          "Modernize legacy Java, JSP, and Servlets into Spring Boot and React with AI.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="absolute -top-40 -left-40 size-[500px] rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="absolute top-40 -right-40 size-[500px] rounded-full bg-chart-4/10 blur-3xl pointer-events-none" />

      <header className="relative border-b border-border/60 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="" width={28} height={28} />
            <span className="font-semibold tracking-tight">LegacyForge</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground">
              Sign in
            </Link>
            <Button asChild size="sm">
              <Link to="/auth">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative max-w-6xl mx-auto px-6 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/5 text-xs text-primary mb-6">
          <Sparkles className="size-3" />
          Powered by Lovable AI · GPT-class agents
        </div>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-[1.05] max-w-3xl mx-auto">
          Modernize legacy Java apps,{" "}
          <span className="text-primary">at AI speed.</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto">
          Drop in your JSP, Servlets, JDBC, and XML configs. LegacyForge
          refactors to Spring Boot 3, generates REST APIs, converts views to
          React, and writes the tests.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth">
              Start free
              <ArrowRight className="size-4 ml-1" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/auth">Sign in</Link>
          </Button>
        </div>
      </section>

      <section className="relative max-w-6xl mx-auto px-6 pb-24 grid md:grid-cols-3 gap-4">
        {[
          {
            icon: Code2,
            title: "AI Refactoring Engine",
            body: "JDBC → JPA. Servlets → @RestController. XML → annotations. Following SOLID by default.",
          },
          {
            icon: GitBranch,
            title: "Side-by-side Diff",
            body: "Inspect every transformation. Monaco-quality syntax highlighting and inline change view.",
          },
          {
            icon: ShieldCheck,
            title: "Production-ready output",
            body: "Generated code is compilable, idiomatic, and ready to drop into your repository.",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-border bg-card p-6 hover:border-primary/40 transition-colors"
          >
            <f.icon className="size-5 text-primary" />
            <h3 className="mt-4 font-semibold">{f.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>

      <footer className="relative border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} LegacyForge · Built with Lovable
      </footer>
    </div>
  );
}
