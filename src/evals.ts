import { briefSchema } from "./types/schema.js";
import type { Brief } from "./types";

export type EvalResult = {
  schemaValid: boolean;
  claimCount: number;
  duplicateClaimCount: number;
  uniqueClaims: Set<string>;
  citationCoverage: number;
  uniqueSourceCount: number;
  passed: boolean;
};

export function evaluateBrief(brief: Brief): EvalResult {
  const schemaValid = briefSchema.safeParse(brief).success;

  const claimCount = brief.claims.length;

  const claimsWithEvidence = brief.claims.filter(
    (c) => c.evidence && c.evidence.length > 0
  ).length;

  function normalize(text: string) {
    return text.toLowerCase().replace(/[^\w\s]/g, "").trim();
  }

  const uniqueClaims = new Set(brief.claims.map(c => normalize(c.claim)));
  const duplicateClaimCount = brief.claims.length - uniqueClaims.size;

  const citationCoverage =
    brief.claims.length === 0 ? 0 : claimsWithEvidence / brief.claims.length;

  const uniqueSourceCount = new Set(
    brief.claims.flatMap((c) => c.evidence.map((e) => e.sourceUrl))
  ).size;

  const passed =
    schemaValid &&
    claimCount >= 3 &&
    citationCoverage === 1 &&
    uniqueSourceCount >= 2;

  return {
    schemaValid,
    claimCount,
    uniqueClaims,
      duplicateClaimCount,
    citationCoverage,
    uniqueSourceCount,
    passed,
  };
}