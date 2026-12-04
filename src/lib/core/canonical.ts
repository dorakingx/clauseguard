import { createHash } from "node:crypto";

/**
 * Canonical JSON (version "cg-json-v1"):
 * - object keys sorted by UTF-16 code unit order, no whitespace;
 * - only strings, booleans, null, arrays, objects and *safe integers* are allowed;
 *   amounts must be decimal strings, so floats never reach a hash;
 * - `undefined` values inside objects are dropped (same as JSON.stringify), but top-level undefined is an error.
 * Key order in the input never changes the output.
 */
export const CANONICAL_JSON_VERSION = "cg-json-v1";

export function canonicalJson(value: unknown): string {
  return encode(value, "$");
}

function encode(v: unknown, path: string): string {
  if (v === null) return "null";
  switch (typeof v) {
    case "string":
      return JSON.stringify(v);
    case "boolean":
      return v ? "true" : "false";
    case "number":
      if (!Number.isSafeInteger(v)) throw new Error(`canonicalJson: non-integer number at ${path}`);
      return String(v);
    case "object": {
      if (Array.isArray(v)) return `[${v.map((x, i) => encode(x, `${path}[${i}]`)).join(",")}]`;
      const obj = v as Record<string, unknown>;
      const keys = Object.keys(obj)
        .filter((k) => obj[k] !== undefined)
        .sort();
      return `{${keys.map((k) => `${JSON.stringify(k)}:${encode(obj[k], `${path}.${k}`)}`).join(",")}}`;
    }
    default:
      throw new Error(`canonicalJson: unsupported ${typeof v} at ${path}`);
  }
}

/** sha256 over bytes or a UTF-8 string, as 0x-prefixed lowercase hex (32 bytes = fits bytes32). */
export function sha256Hex(data: string | Uint8Array): `0x${string}` {
  const h = createHash("sha256");
  h.update(typeof data === "string" ? Buffer.from(data, "utf8") : data);
  return `0x${h.digest("hex")}`;
}

export function hashCanonical(value: unknown): `0x${string}` {
  return sha256Hex(canonicalJson(value));
}
