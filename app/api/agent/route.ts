import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export const maxDuration = 60;
type Provider = "openai" | "openrouter" | "groq" | "gemini";
function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") return fail("Request tidak valid.");
    const input = body as Record<string, unknown>;
    const provider = String(input.provider || "") as Provider;
    const apiKey = String(input.apiKey || "").trim();
    const model = String(input.model || "").trim();
    const system = String(input.system || "").slice(0, 12000);
    const prompt = String(input.prompt || "").slice(0, 30000);
    if (!["openai", "openrouter", "groq", "gemini"].includes(provider)) return fail("Provider tidak didukung.");
    if (!apiKey) return fail("API key belum diisi.");
    if (!prompt) return fail("Instruksi tidak boleh kosong.");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);
    try {
      if (provider === "gemini") {
        const selectedModel = model || "gemini-2.0-flash";
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const response = await fetch(url, {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 4096 }
          })
        });
        const data: unknown = await response.json();
        const result = data as { error?: { message?: string }; candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        if (!response.ok) return fail(result.error?.message || "Gemini API request gagal.", response.status);
        const content = result.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\n");
        if (!content) return fail("Gemini tidak mengembalikan teks.", 502);
        return NextResponse.json({ content });
      }
      const endpoints: Record<Exclude<Provider, "gemini">, string> = {
        openai: "https://api.openai.com/v1/chat/completions",
        openrouter: "https://openrouter.ai/api/v1/chat/completions",
        groq: "https://api.groq.com/openai/v1/chat/completions"
      };
      const defaults: Record<Exclude<Provider, "gemini">, string> = {
        openai: "gpt-4o-mini", openrouter: "openai/gpt-4o-mini", groq: "llama-3.3-70b-versatile"
      };
      const selected = provider as Exclude<Provider, "gemini">;
      const headers: Record<string, string> = {
        "Content-Type": "application/json", Authorization: `Bearer ${apiKey}`
      };
      if (provider === "openrouter") {
        headers["HTTP-Referer"] = "https://kantor-ai-workspace.vercel.app";
        headers["X-Title"] = "Kantor AI Workspace";
      }
      const response = await fetch(endpoints[selected], {
        method: "POST", headers, signal: controller.signal,
        body: JSON.stringify({
          model: model || defaults[selected],
          messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
          temperature: 0.7, max_tokens: 4096
        })
      });
      const data: unknown = await response.json();
      const result = data as { error?: { message?: string }; choices?: Array<{ message?: { content?: string } }> };
      if (!response.ok) return fail(result.error?.message || "Provider API request gagal.", response.status);
      const content = result.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) return fail("Provider tidak mengembalikan konten valid.", 502);
      return NextResponse.json({ content });
    } finally {
      clearTimeout(timeout);
    }
  } catch (cause) {
    if (cause instanceof Error && cause.name === "AbortError") return fail("Request AI melewati batas waktu.", 504);
    return fail("Terjadi kesalahan saat memproses request.", 500);
  }
}
