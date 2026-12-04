import { execFileSync } from "node:child_process";
import { sha256Hex } from "../core/canonical";
import type { Hex } from "../core/types";

export const DEFAULT_MODEL = process.env.CG_MODEL ?? "gemini-3.5-flash";
const API = "https://generativelanguage.googleapis.com/v1beta/models";

export class ModelUnavailableError extends Error {}
export class ModelBudgetError extends Error {}

/** Reads the key at call time: env first, then the macOS login Keychain (service GEMINI_API_KEY). Never logged. */
export function readGeminiKey(): string | null {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  if (process.platform !== "darwin" || process.env.CG_NO_KEYCHAIN === "1") return null;
  try {
    const v = execFileSync("security", ["find-generic-password", "-a", process.env.USER ?? "", "-s", "GEMINI_API_KEY", "-w"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return v || null;
  } catch {
    return null;
  }
}

export function modelConfigured(): boolean {
  return readGeminiKey() !== null;
}

/** Per-process hard cap on model calls (protects against loops and runaway spend). */
let callsThisProcess = 0;
/** Minimum spacing between calls (free-tier per-minute quotas). Default 7 s; set CG_MIN_CALL_INTERVAL_MS=0 to disable. */
let lastCallAt = 0;
async function pace(): Promise<void> {
  const gap = Number(process.env.CG_MIN_CALL_INTERVAL_MS ?? 7000);
  const wait = lastCallAt + gap - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCallAt = Date.now();
}
export function maxCalls(): number {
  return Number(process.env.CG_MAX_MODEL_CALLS ?? 24);
}
export function callsUsed(): number {
  return callsThisProcess;
}

export interface GeminiResult {
  text: string;
  raw_sha256: Hex;
  latency_ms: number;
  attempts: number;
  usage: { input_tokens?: number; output_tokens?: number; thinking_tokens?: number };
  model_version?: string;
}

/**
 * One bounded generateContent call: JSON-only response with a schema, temperature 0, capped output and
 * thinking budget, no tools. Retries once only on transport errors (network / 429 / 5xx), never on content.
 */
export async function generateJson(input: {
  model: string;
  system: string;
  user: string;
  responseSchema: unknown;
  maxOutputTokens?: number;
  timeoutMs?: number;
}): Promise<GeminiResult> {
  const key = readGeminiKey();
  if (!key) throw new ModelUnavailableError("No model key configured (GEMINI_API_KEY).");
  if (callsThisProcess >= maxCalls()) throw new ModelBudgetError(`Model call cap reached (${maxCalls()}).`);

  const body = {
    systemInstruction: { parts: [{ text: input.system }] },
    contents: [{ role: "user", parts: [{ text: input.user }] }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: input.maxOutputTokens ?? 4096,
      responseMimeType: "application/json",
      responseSchema: input.responseSchema,
      thinkingConfig: { thinkingBudget: 1024 },
    },
  };
  const started = Date.now();
  let attempts = 0;
  let lastErr = "";
  while (attempts < 2) {
    attempts++;
    await pace();
    callsThisProcess++;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), input.timeoutMs ?? 60_000);
    try {
      const res = await fetch(`${API}/${encodeURIComponent(input.model)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      const json = (await res.json().catch(() => ({}))) as any;
      if (!res.ok) {
        lastErr = `HTTP ${res.status}: ${String(json?.error?.message ?? "").slice(0, 200)}`;
        if ((res.status === 429 || res.status >= 500) && attempts < 2 && callsThisProcess < maxCalls()) {
          await new Promise((r) => setTimeout(r, res.status === 429 ? 30_000 : 2000));
          continue;
        }
        throw new Error(lastErr);
      }
      const parts: any[] = json?.candidates?.[0]?.content?.parts ?? [];
      const text = parts.filter((p) => !p.thought && typeof p.text === "string").map((p) => p.text).join("");
      if (!text) throw new Error(`empty model response (finishReason=${json?.candidates?.[0]?.finishReason ?? "?"})`);
      const u = json?.usageMetadata ?? {};
      return {
        text,
        raw_sha256: sha256Hex(text),
        latency_ms: Date.now() - started,
        attempts,
        usage: { input_tokens: u.promptTokenCount, output_tokens: u.candidatesTokenCount, thinking_tokens: u.thoughtsTokenCount },
        model_version: json?.modelVersion,
      };
    } catch (e: any) {
      lastErr = e?.name === "AbortError" ? "timeout" : String(e?.message ?? e);
      const transport = e?.name === "AbortError" || /fetch failed|ECONN|ETIMEDOUT|socket/i.test(lastErr);
      if (transport && attempts < 2 && callsThisProcess < maxCalls()) {
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      throw new Error(lastErr);
    } finally {
      clearTimeout(t);
    }
  }
  throw new Error(lastErr || "model call failed");
}
