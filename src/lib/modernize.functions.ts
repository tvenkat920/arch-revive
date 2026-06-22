import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const SYSTEM_PROMPT = `You are a senior Java architect who modernizes legacy enterprise code into clean, idiomatic Spring Boot 3 / Java 21.

Rules:
- Convert JDBC -> Spring Data JPA, Servlets -> @RestController, XML config -> annotations, JSP -> React+TypeScript functional component as appropriate.
- Apply SOLID, dependency injection, constructor injection, DTOs, validation, exception handling.
- Output valid, compilable code only. No markdown fences, no commentary outside the JSON.
- Be terse but complete.

Respond ONLY as compact JSON matching this schema:
{
  "summary": "1-2 sentence high-level description of what changed",
  "highlights": ["bullet of key change", "..."],
  "modernized_code": "full modernized source as a single string"
}`;

export const modernizeFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      fileId: z.string().uuid(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: file, error } = await supabase
      .from("project_files")
      .select("*")
      .eq("id", data.fileId)
      .maybeSingle();
    if (error || !file) throw new Error("File not found");

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY not configured");

    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-3-flash-preview");

    const prompt = `Source file: ${file.path}\nLanguage: ${file.language}\n\n--- CODE START ---\n${file.content}\n--- CODE END ---`;

    let result;
    try {
      result = await generateText({
        model,
        system: SYSTEM_PROMPT,
        prompt,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("429")) throw new Error("AI rate limit hit. Try again in a moment.");
      if (msg.includes("402")) throw new Error("AI credits exhausted. Add credits in workspace settings.");
      throw new Error(`AI request failed: ${msg}`);
    }

    // Try to parse JSON; tolerate stray fences
    const raw = result.text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    let parsed: { summary?: string; highlights?: string[]; modernized_code?: string };
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = { modernized_code: raw, summary: "Modernized code generated." };
    }

    const modernized = parsed.modernized_code ?? "";
    const summary =
      (parsed.summary ?? "") +
      (parsed.highlights?.length ? "\n\n• " + parsed.highlights.join("\n• ") : "");

    const { data: inserted, error: insertErr } = await supabase
      .from("refactorings")
      .insert({
        file_id: file.id,
        project_id: file.project_id,
        user_id: userId,
        modernized_code: modernized,
        summary,
        model: "google/gemini-3-flash-preview",
      })
      .select()
      .single();
    if (insertErr) throw new Error(insertErr.message);

    await supabase
      .from("projects")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", file.project_id);

    return inserted;
  });
