export type SourceType =
  | "official"
  | "docs"
  | "news"
  | "blog"
  | "unknown";

export type SearchResult = {
  title: string;
  url: string;
  snippet: string;
  domain?: string;
};

export type SourceNote = {
  url: string;
  title?: string;
  text: string;
  snippet?: string;
  retrievedAt: string;
  sourceType?: SourceType;
};

export type Evidence = {
  sourceUrl: string;
  snippet: string;
};

export type Claim = {
  claim: string;
  evidence: Evidence[];
  confidence: "low" | "medium" | "high";
};

export type Brief = {
  topic: string;
  executiveSummary: string;
  claims: Claim[];
  openQuestions: string[];
  nextVerificationSteps: string[];
};


export type AgentState = {
  topic: string;
  notes: Array<{
    url: string;
    title?: string;
    text: string;
  }>;
  searchHistory: string[];
  visitedUrls: string[];
  finalBrief?: Brief;
};