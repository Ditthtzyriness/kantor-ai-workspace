import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type Provider =
  | "openai"
  | "gemini"
  | "anthropic"
  | "groq"
  | "openrouter"
  | "deepseek"
  | "ollama"
  | "custom";

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") return fail("Request tidak valid.");

    const input = body as Record<string, unknown>;
    const provider = String(input.provider || "openai") as Provider;
    const apiKey = String(input.apiKey || "").trim();
    const baseUrl = String(input.baseUrl || "").trim().replace(/\/+$/, "");
    const model = String(input.model || "").trim();
    const system = String(input.system || "").slice(0, 15000);
    const prompt = String(input.prompt || "").slice(0, 35000);
    const temperature = Number.isFinite(Number(input.temperature))
      ? Math.max(0, Math.min(2, Number(input.temperature)))
      : 0.7;

    if (!prompt) return fail("Instruksi tidak boleh kosong.");
    if (provider !== "ollama" && provider !== "custom" && !apiKey) {
      return fail("API key belum diisi.");
    }
    if (provider === "custom" && !baseUrl) {
      return fail("Custom Endpoint URL wajib diisi untuk mode Custom.");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);

    try {
      // 1. Google Gemini Native API
      if (provider === "gemini") {
        const selectedModel = model || "gemini-2.0-flash";
        const host = baseUrl || "https://generativelanguage.googleapis.com/v1beta";
        const url = `${host}/models/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature, maxOutputTokens: 4096 },
          }),
        });
        const data: unknown = await response.json();
        const result = data as {
          error?: { message?: string };
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        if (!response.ok) return fail(result.error?.message || "Gemini API gagal.", response.status);
        const content = result.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("\n");
        if (!content) return fail("Gemini tidak mengembalikan teks.", 502);
        return NextResponse.json({ content });
      }

      // 2. Anthropic Claude Native API
      if (provider === "anthropic") {
        const url = baseUrl || "https://api.anthropic.com/v1/messages";
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: model || "claude-3-5-sonnet-latest",
            max_tokens: 4096,
            temperature,
            system,
            messages: [{ role: "user", content: prompt }],
          }),
        });
        const data: unknown = await response.json();
        const result = data as {
          error?: { message?: string };
          content?: Array<{ type?: string; text?: string }>;
        };
        if (!response.ok) return fail(result.error?.message || "Anthropic API gagal.", response.status);
        const content = result.content?.map((c) => c.text || "").join("\n");
        if (!content) return fail("Anthropic tidak mengembalikan teks.", 502);
        return NextResponse.json({ content });
      }

      // 3. OpenAI & Semua OpenAI-Compatible Endpoints (OpenRouter, Groq, DeepSeek, Ollama, LocalAI, Custom Proxy)
      const defaultEndpoints: Record<string, string> = {
        openai: "https://api.openai.com/v1/chat/completions",
        openrouter: "https://openrouter.ai/api/v1/chat/completions",
        groq: "https://api.groq.com/openai/v1/chat/completions",
        deepseek: "https://api.deepseek.com/chat/completions",
        ollama: "http://127.0.0.1:11434/v1/chat/completions",
      };

      const defaultModels: Record<string, string> = {
        openai: "gpt-4o-mini",
        openrouter: "openai/gpt-4o-mini",
        groq: "llama-3.3-70b-versatile",
        deepseek: "deepseek-chat",
        ollama: "llama3.2",
        custom: "gpt-4o-mini",
      };

      let targetUrl = defaultEndpoints[provider] || "";
      if (baseUrl) {
        targetUrl = baseUrl.endsWith("/chat/completions")
          ? baseUrl
          : `${baseUrl}/chat/completions`;
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
      }
      if (provider === "openrouter") {
        headers["HTTP-Referer"] = "https://kantor-ai-workspace.vercel.app";
        headers["X-Title"] = "Kantor AI 3D Workspace";
      }

      const response = await fetch(targetUrl, {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model: model || defaultModels[provider] || "gpt-4o-mini",
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
          temperature,
          max_tokens: 4096,
        }),
      });

      const data: unknown = await response.json();
      const result = data as {
        error?: { message?: string };
        choices?: Array<{ message?: { content?: string } }>;
      };
      if (!response.ok) {
        return fail(result.error?.message || `Endpoint error (${response.status}).`, response.status);
      }
      const content = result.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) {
        return fail("Endpoint tidak mengembalikan konten valid.", 502);
      }
      return NextResponse.json({ content });
    } finally {
      clearTimeout(timeout);
    }
  } catch (cause) {
    if (cause instanceof Error && cause.name === "AbortError") {
      return fail("Request AI melewati batas waktu (55 detik).", 504);
    }
    return fail("Gagal terhubung ke endpoint AI. Periksa URL & API Key.", 500);
  }
}
