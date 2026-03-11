import type { Brief, SourceNote } from "./types";
import { briefSchema } from "./types/schema.js";

export type EvalResult = {
  schemaValid: boolean;
  claimCount: number;
  citationCoverage: number;
  uniqueSourceCount: number;
  duplicateClaimCount: number;
  summaryTooLong: boolean;
  notesCollected?: number;
  shortNotesCount?: number;
  trustedSourceRatio?: number;
  passed: boolean;
};

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\w\s]/g, "").replace(/\s+/g, " ").trim();
}

export function evaluateBrief(
  brief: Brief,
  notes: SourceNote[] = []
): EvalResult {
  const schemaValid = briefSchema.safeParse(brief).success;
  const claimCount = brief.claims.length;

  const claimsWithEvidence = brief.claims.filter((c) => c.evidence.length > 0).length;
  const citationCoverage = claimCount === 0 ? 0 : claimsWithEvidence / claimCount;

  const uniqueSourceCount = new Set(
    brief.claims.flatMap((c) => c.evidence.map((e) => e.sourceUrl))
  ).size;

  const normalizedClaims = brief.claims.map((c) => normalize(c.claim));
  const duplicateClaimCount =
    normalizedClaims.length - new Set(normalizedClaims).size;

  const summaryTooLong = brief.executiveSummary.length > 1200;

  const notesCollected = notes.length;
  const shortNotesCount = notes.filter((n) => n.text.length < 500).length;
  const trustedCount = notes.filter(
    (n) => n.sourceType === "official" || n.sourceType === "docs"
  ).length;
  const trustedSourceRatio = notes.length === 0 ? 0 : trustedCount / notes.length;

  const passed =
    schemaValid &&
    claimCount >= 3 &&
    citationCoverage === 1 &&
    uniqueSourceCount >= 2 &&
    duplicateClaimCount === 0 &&
    !summaryTooLong &&
    notesCollected >= 2;

  return {
    schemaValid,
    claimCount,
    citationCoverage,
    uniqueSourceCount,
    duplicateClaimCount,
    summaryTooLong,
    notesCollected,
    shortNotesCount,
    trustedSourceRatio,
    passed,
  };
}