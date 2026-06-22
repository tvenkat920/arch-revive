import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { modernizeFile } from "@/lib/modernize.functions";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  FileCode2,
  Sparkles,
  Upload,
  Trash2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/projects/$projectId")({
  head: () => ({ meta: [{ title: "Project · LegacyForge" }] }),
  component: ProjectPage,
});

const ACCEPTED = [".java", ".jsp", ".xml", ".properties", ".jspx", ".jspf"];

function languageFor(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "java") return "java";
  if (ext === "jsp" || ext === "jspx" || ext === "jspf") return "jsp";
  if (ext === "xml") return "xml";
  if (ext === "properties") return "properties";
  return "text";
}

function ProjectPage() {
  const { projectId } = Route.useParams();
  const qc = useQueryClient();
  const modernize = useServerFn(modernizeFile);
  const fileInput = useRef<HTMLInputElement>(null);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const project = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const files = useQuery({
    queryKey: ["files", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("project_files")
        .select("*")
        .eq("project_id", projectId)
        .order("path");
      if (error) throw error;
      return data;
    },
  });

  const activeFile = files.data?.find((f) => f.id === activeFileId) ?? files.data?.[0];
  const activeFileResolvedId = activeFile?.id ?? null;

  const refactor = useQuery({
    queryKey: ["refactor", activeFileResolvedId],
    enabled: !!activeFileResolvedId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("refactorings")
        .select("*")
        .eq("file_id", activeFileResolvedId!)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const uploadFiles = async (fileList: FileList) => {
    setUploading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Not signed in");
      const rows = await Promise.all(
        Array.from(fileList)
          .filter((f) => ACCEPTED.some((ext) => f.name.toLowerCase().endsWith(ext)))
          .filter((f) => f.size < 500_000) // 500KB cap per file
          .map(async (f) => ({
            project_id: projectId,
            user_id: u.user!.id,
            path: f.name,
            language: languageFor(f.name),
            size_bytes: f.size,
            content: await f.text(),
          })),
      );
      if (rows.length === 0) {
        toast.error("No accepted files (.java, .jsp, .xml, .properties under 500KB)");
        return;
      }
      const { error } = await supabase.from("project_files").insert(rows);
      if (error) throw error;
      toast.success(`Uploaded ${rows.length} file${rows.length === 1 ? "" : "s"}`);
      qc.invalidateQueries({ queryKey: ["files", projectId] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const runModernize = useMutation({
    mutationFn: async (fileId: string) => {
      await supabase
        .from("projects")
        .update({ status: "refactoring" })
        .eq("id", projectId);
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      return modernize({ data: { fileId } });
    },
    onSuccess: () => {
      toast.success("Modernization complete");
      qc.invalidateQueries({ queryKey: ["refactor", activeFileResolvedId] });
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "AI failed"),
  });

  const deleteFile = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("project_files").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["files", projectId] });
      setActiveFileId(null);
    },
  });

  if (project.isLoading) {
    return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  }
  if (!project.data) {
    return <div className="p-8 text-sm text-muted-foreground">Project not found.</div>;
  }

  return (
    <div className="flex flex-col h-screen">
      <header className="border-b border-border px-6 py-4 flex items-center justify-between bg-card/30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/projects"
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-semibold tracking-tight truncate">
              {project.data.name}
            </h1>
            <p className="text-xs text-muted-foreground truncate">
              {project.data.description || "No description"}
            </p>
          </div>
          <Badge variant="secondary" className="ml-2 capitalize">
            {project.data.status}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInput}
            multiple
            accept={ACCEPTED.join(",")}
            className="hidden"
            onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          />
          <Button
            variant="outline"
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 className="size-4 mr-1 animate-spin" />
            ) : (
              <Upload className="size-4 mr-1" />
            )}
            Upload code
          </Button>
          <Button
            onClick={() => activeFile && runModernize.mutate(activeFile.id)}
            disabled={!activeFile || runModernize.isPending}
          >
            {runModernize.isPending ? (
              <Loader2 className="size-4 mr-1 animate-spin" />
            ) : (
              <Sparkles className="size-4 mr-1" />
            )}
            Modernize file
          </Button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* File tree */}
        <aside className="w-64 border-r border-border bg-card/20 overflow-y-auto">
          <div className="p-3 text-[11px] uppercase tracking-wider text-muted-foreground">
            Files ({files.data?.length ?? 0})
          </div>
          {files.data?.length === 0 && (
            <DropZone onFiles={uploadFiles} />
          )}
          <ul className="px-2 pb-4 space-y-0.5">
            {files.data?.map((f) => (
              <li key={f.id}>
                <button
                  onClick={() => setActiveFileId(f.id)}
                  className={`group w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-md text-sm ${
                    activeFile?.id === f.id
                      ? "bg-primary/15 text-foreground"
                      : "text-muted-foreground hover:bg-card hover:text-foreground"
                  }`}
                >
                  <FileCode2 className="size-3.5 shrink-0" />
                  <span className="truncate flex-1 font-mono text-xs">{f.path}</span>
                  <Trash2
                    className="size-3.5 opacity-0 group-hover:opacity-100 hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteFile.mutate(f.id);
                    }}
                  />
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Diff viewer */}
        <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
          {!activeFile ? (
            <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
              Upload some legacy Java, JSP, or XML to begin.
            </div>
          ) : (
            <div className="grid grid-cols-2 flex-1 min-h-0">
              <CodePane
                title="Legacy"
                subtitle={activeFile.path}
                language={activeFile.language}
                code={activeFile.content}
                tone="legacy"
              />
              <CodePane
                title="Modernized"
                subtitle={
                  refactor.data
                    ? `Spring Boot · ${new Date(refactor.data.created_at).toLocaleString()}`
                    : "Not yet generated"
                }
                language="java"
                code={
                  refactor.data?.modernized_code ??
                  "// Click 'Modernize file' to generate Spring Boot 3 equivalent."
                }
                tone="modern"
                summary={refactor.data?.summary ?? undefined}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CodePane({
  title,
  subtitle,
  code,
  tone,
  summary,
}: {
  title: string;
  subtitle: string;
  language: string;
  code: string;
  tone: "legacy" | "modern";
  summary?: string;
}) {
  const accent =
    tone === "legacy"
      ? "border-destructive/40 bg-destructive/5"
      : "border-success/40 bg-success/5";
  return (
    <div className="flex flex-col min-h-0 border-l border-border first:border-l-0">
      <div className={`px-4 py-2.5 border-b border-border flex items-center justify-between ${accent}`}>
        <div className="min-w-0">
          <div className="text-xs font-semibold uppercase tracking-wider">{title}</div>
          <div className="text-[11px] text-muted-foreground font-mono truncate">
            {subtitle}
          </div>
        </div>
      </div>
      {summary && (
        <div className="px-4 py-2 bg-primary/5 border-b border-border text-xs text-muted-foreground whitespace-pre-wrap">
          {summary}
        </div>
      )}
      <pre className="flex-1 overflow-auto p-4 text-xs font-mono leading-relaxed text-foreground/90">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function DropZone({ onFiles }: { onFiles: (files: FileList) => void }) {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files) onFiles(e.dataTransfer.files);
      }}
      className={`m-3 rounded-lg border border-dashed p-6 text-center text-xs transition-colors ${
        over ? "border-primary bg-primary/5" : "border-border text-muted-foreground"
      }`}
    >
      <Upload className="size-5 mx-auto mb-2" />
      Drop .java / .jsp / .xml here
    </div>
  );
}
