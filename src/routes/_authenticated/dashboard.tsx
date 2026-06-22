import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FolderGit2, FileCode2, Sparkles, TrendingUp, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · LegacyForge" }] }),
  component: Dashboard,
});

function Dashboard() {
  const stats = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [projects, files, refactors] = await Promise.all([
        supabase.from("projects").select("id, status, created_at"),
        supabase.from("project_files").select("id, language"),
        supabase.from("refactorings").select("id, created_at"),
      ]);
      return {
        projects: projects.data ?? [],
        files: files.data ?? [],
        refactors: refactors.data ?? [],
      };
    },
  });

  const projects = stats.data?.projects ?? [];
  const files = stats.data?.files ?? [];
  const refactors = stats.data?.refactors ?? [];

  const completed = projects.filter((p) => p.status === "completed").length;
  const successRate = projects.length
    ? Math.round((completed / projects.length) * 100)
    : 0;

  // Trend: refactorings per day, last 7 days
  const trend = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const count = refactors.filter((r) => r.created_at.slice(0, 10) === key).length;
    return { day: d.toLocaleDateString(undefined, { weekday: "short" }), count };
  });

  // Language distribution
  const langMap = new Map<string, number>();
  for (const f of files) langMap.set(f.language, (langMap.get(f.language) ?? 0) + 1);
  const langs = Array.from(langMap.entries()).map(([language, count]) => ({
    language,
    count,
  }));

  const cards = [
    { label: "Total Projects", value: projects.length, icon: FolderGit2, accent: "text-primary" },
    { label: "Files Processed", value: files.length, icon: FileCode2, accent: "text-chart-2" },
    { label: "Refactorings", value: refactors.length, icon: Sparkles, accent: "text-chart-4" },
    { label: "Success Rate", value: `${successRate}%`, icon: TrendingUp, accent: "text-chart-3" },
  ];

  return (
    <div className="p-8 space-y-8 max-w-7xl">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Modernization activity across your workspace.
          </p>
        </div>
        <Button asChild>
          <Link to="/projects">
            <Plus className="size-4 mr-1" />
            New project
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-border bg-card p-5 hover:border-primary/30 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">
                {c.label}
              </span>
              <c.icon className={`size-4 ${c.accent}`} />
            </div>
            <div className="mt-3 text-3xl font-semibold tracking-tight">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6">
          <div className="flex items-baseline justify-between">
            <div>
              <h3 className="font-semibold">Refactoring Trend</h3>
              <p className="text-xs text-muted-foreground">Last 7 days</p>
            </div>
          </div>
          <div className="h-64 mt-4">
            <ResponsiveContainer>
              <LineChart data={trend}>
                <CartesianGrid stroke="oklch(1 0 0 / 6%)" vertical={false} />
                <XAxis
                  dataKey="day"
                  stroke="oklch(0.68 0.02 250)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="oklch(0.68 0.02 250)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "oklch(0.20 0.028 250)",
                    border: "1px solid oklch(1 0 0 / 10%)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="oklch(0.78 0.16 200)"
                  strokeWidth={2}
                  dot={{ fill: "oklch(0.78 0.16 200)", r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-semibold">Language Distribution</h3>
          <p className="text-xs text-muted-foreground">Across uploaded files</p>
          <div className="h-64 mt-4">
            {langs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No files yet
              </div>
            ) : (
              <ResponsiveContainer>
                <BarChart data={langs}>
                  <CartesianGrid stroke="oklch(1 0 0 / 6%)" vertical={false} />
                  <XAxis
                    dataKey="language"
                    stroke="oklch(0.68 0.02 250)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="oklch(0.68 0.02 250)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "oklch(0.20 0.028 250)",
                      border: "1px solid oklch(1 0 0 / 10%)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="oklch(0.78 0.16 200)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
