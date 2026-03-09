import { z } from "zod";

export const evidenceSchema = z.object({
  sourceUrl: z.string().url(),
  snippet: z.string().min(1),
});

export const claimSchema = z.object({
  claim: z.string().min(1),
  evidence: z.array(evidenceSchema).min(1),
  confidence: z.enum(["low", "medium", "high"]),
});

export const briefSchema = z.object({
  topic: z.string().min(1),
  executiveSummary: z.string().min(1),
  claims: z.array(claimSchema).min(3).max(8),
  openQuestions: z.array(z.string()).min(1).max(8),
  nextVerificationSteps: z.array(z.string()).min(1).max(8),
});

export type BriefSchema = z.infer<typeof briefSchema>;