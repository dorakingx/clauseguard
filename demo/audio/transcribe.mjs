// Transcribes one WAV with timestamps per sentence (Gemini audio understanding), to check a clip by itself.
// Usage: node demo/audio/transcribe.mjs demo/out/audio/scenes/<id>.wav   Key from the Keychain, never printed.
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import os from "node:os";
const KEY = execFileSync("security", ["find-generic-password", "-a", os.userInfo().username, "-s", "GEMINI_API_KEY", "-w"], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
try {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.STT_MODEL ?? "gemini-3.5-flash"}:generateContent`, { method: "POST", headers: { "x-goog-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: "Transcribe this audio verbatim, one line per sentence, each line prefixed with its start time in seconds like [12.3]. Mark any stretch longer than 1 s without speech as [silence a-b]." }, { inline_data: { mime_type: "audio/wav", data: fs.readFileSync(process.argv[2]).toString("base64") } }] }], generationConfig: { temperature: 0 } }) });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  console.log((await res.json()).candidates[0].content.parts.map((p) => p.text).join(""));
} catch (e) { console.error(String(e.message).replaceAll(KEY, "[redacted]")); process.exitCode = 1; }
