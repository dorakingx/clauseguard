// Finds where each scene's passage starts in the one-request narration (demo/out/audio/scenes/all.wav): one Gemini
// audio-understanding request returns the start time of each passage; split-at.py then cuts at the nearest pause.
// Key from the Keychain (GEMINI_API_KEY), sent only as a header, never printed.
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const root = path.join(import.meta.dirname, "..", "..");
const A = path.join(root, "demo/out/audio");
const MODEL = process.env.STT_MODEL ?? "gemini-3.5-flash";
const KEY = execFileSync("security", ["find-generic-password", "-a", os.userInfo().username, "-s", "GEMINI_API_KEY", "-w"], { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
const nar = JSON.parse(fs.readFileSync(path.join(A, "narration.json"), "utf8")).scenes;
const list = nar.map((s, i) => `${i + 1}. starts with: "${s.text.split(/\s+/).slice(0, 8).join(" ")}"`).join("\n");
const prompt = `This audio is one narrator reading ${nar.length} passages in order. For each passage, give the time in seconds (decimal, from the start of the audio) when its first word begins.\n${list}\nReply with only a JSON array of ${nar.length} numbers.`;
try {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, { method: "POST", headers: { "x-goog-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: "audio/wav", data: fs.readFileSync(path.join(A, "scenes/all.wav")).toString("base64") } }] }], generationConfig: { responseMimeType: "application/json", temperature: 0 } }) });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const j = await res.json();
  const starts = JSON.parse(j.candidates[0].content.parts.map((p) => p.text).join(""));
  fs.writeFileSync(path.join(A, "starts.json"), JSON.stringify({ model: MODEL, starts }, null, 1));
  console.log(JSON.stringify(starts));
} catch (e) { console.error(String(e.message).replaceAll(KEY, "[redacted]")); process.exitCode = 1; }
