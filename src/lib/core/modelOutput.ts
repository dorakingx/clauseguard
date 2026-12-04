import { z } from "zod";

/** What the model must return (identical for Baseline and the Candidate's judge step). */
export const ModelClauseSchema = z
  .object({
    clause_id: z.string().max(8),
    status: z.enum(["satisfied", "not_satisfied", "unknown"]),
    source_id: z.enum(["rule", "news"]).nullable(),
    quote: z.string().max(600),
    occurrence: z.number().int().min(1).max(50).nullable().optional(),
    reason: z.string().min(1).max(400),
    missing: z.string().max(400).nullable(),
  })
  .strict();

export const ModelOutputSchema = z
  .object({
    clauses: z.array(ModelClauseSchema).min(1).max(20),
    summary: z.string().min(1).max(400),
  })
  .strict();

export type ModelOutput = z.infer<typeof ModelOutputSchema>;
export type ModelClause = z.infer<typeof ModelClauseSchema>;

/**
 * JSON schema handed to the model API as the response schema (OpenAPI subset used by Gemini).
 * The API-level schema is a convenience; the zod schema above is what is enforced.
 */
export const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    clauses: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          clause_id: { type: "STRING" },
          status: { type: "STRING", enum: ["satisfied", "not_satisfied", "unknown"] },
          source_id: { type: "STRING", enum: ["rule", "news"], nullable: true },
          quote: { type: "STRING" },
          occurrence: { type: "INTEGER", nullable: true },
          reason: { type: "STRING" },
          missing: { type: "STRING", nullable: true },
        },
        required: ["clause_id", "status", "source_id", "quote", "reason", "missing"],
        propertyOrdering: ["clause_id", "status", "source_id", "quote", "occurrence", "reason", "missing"],
      },
    },
    summary: { type: "STRING" },
  },
  required: ["clauses", "summary"],
  propertyOrdering: ["clauses", "summary"],
} as const;
