import { sha256Hex } from "./canonical";

/**
 * Text normalisation "cg-text-v1". The normalised text is the ONLY text the model sees and the
 * ONLY text quotes are checked against. The raw bytes hash is kept separately and never mixed up.
 *  1. decode UTF-8, drop a leading BOM
 *  2. CRLF and lone CR -> LF
 *  3. Unicode NFC
 *  4. strip trailing spaces/tabs on every line
 *  5. trim leading and trailing blank lines (no final newline)
 */
export const TEXT_NORMALIZATION_VERSION = "cg-text-v1";

export function normalizeText(raw: string): string {
  let t = raw.startsWith("﻿") ? raw.slice(1) : raw;
  t = t.replace(/\r\n?/g, "\n").normalize("NFC");
  t = t
    .split("\n")
    .map((l) => l.replace(/[ \t]+$/u, ""))
    .join("\n");
  return t.replace(/^\n+/, "").replace(/\n+$/, "");
}

export interface TextHashes {
  raw_sha256: `0x${string}`;
  text_sha256: `0x${string}`;
  normalization: typeof TEXT_NORMALIZATION_VERSION;
  chars: number;
}

export function hashText(rawBytes: Uint8Array | string): { text: string; hashes: TextHashes } {
  const bytes = typeof rawBytes === "string" ? Buffer.from(rawBytes, "utf8") : rawBytes;
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const text = normalizeText(decoded);
  return {
    text,
    hashes: {
      raw_sha256: sha256Hex(bytes),
      text_sha256: sha256Hex(text),
      normalization: TEXT_NORMALIZATION_VERSION,
      chars: text.length,
    },
  };
}
