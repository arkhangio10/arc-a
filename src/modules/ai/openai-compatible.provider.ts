import type { Env } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";
import type { AIProvider, CompleteJsonParams } from "./ai.provider.js";

export class OpenAICompatibleProvider implements AIProvider {
  constructor(private readonly env: Env) {}

  /** Lightweight auth check — GET /v1/models (no chat tokens). */
  async verifyApiKey(): Promise<{ ok: true } | { ok: false; message: string }> {
    const base = this.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
    const key = this.env.OPENAI_API_KEY;
    if (!key) return { ok: false, message: "OPENAI_API_KEY is not set" };

    const url = `${base.replace(/\/$/, "")}/models`;
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: { Authorization: `Bearer ${key}` },
      });
      if (!res.ok) {
        const text = await res.text();
        const hint =
          res.status === 401
            ? "Invalid or revoked API key."
            : res.status === 429
              ? "Rate limited by OpenAI."
              : "See OpenAI error body below.";
        return {
          ok: false,
          message: `OpenAI returned HTTP ${res.status}. ${hint} ${text.slice(0, 280)}`,
        };
      }
      return { ok: true };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return { ok: false, message: `OpenAI request failed (${msg}). Check network and OPENAI_BASE_URL.` };
    }
  }

  async completeJson(params: CompleteJsonParams): Promise<string> {
    const base = this.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
    const key = this.env.OPENAI_API_KEY;
    if (!key) {
      throw new AppError("AI_ERROR", "OPENAI_API_KEY is not set", 502);
    }

    const url = `${base.replace(/\/$/, "")}/chat/completions`;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: params.model ?? "gpt-4o-mini",
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: params.system },
            { role: "user", content: params.user },
          ],
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        const statusCode =
          res.status === 401 ? 401 : res.status === 429 ? 503 : res.status >= 500 ? 502 : 502;
        const details =
          this.env.NODE_ENV === "development" ? { openai_status: res.status, body: text.slice(0, 500) } : undefined;
        throw new AppError(
          "AI_ERROR",
          `OpenAI chat request failed (${res.status}). Check API key, billing, and model access.`,
          statusCode,
          details,
        );
      }
      let data: { choices?: { message?: { content?: string } }[] };
      try {
        data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      } catch {
        throw new AppError("AI_ERROR", "OpenAI returned invalid JSON for chat/completions response", 502);
      }
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        throw new AppError("AI_ERROR", "OpenAI returned empty response content", 502);
      }
      return content;
    } catch (e) {
      if (e instanceof AppError) throw e;
      const msg = e instanceof Error ? e.message : String(e);
      throw new AppError("AI_ERROR", `OpenAI network or request failed: ${msg}`, 502);
    }
  }
}
