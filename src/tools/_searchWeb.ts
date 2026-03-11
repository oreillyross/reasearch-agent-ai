import type { SearchResult } from "../types";

const SEARCH_MODE = process.env.SEARCH_MODE ?? "mock";
// "mock" | "real"

const DEFAULT_RESULTS: SearchResult[] = [
  {
    title: "Agentic AI overview",
    url: "https://example.com/agentic-ai-overview",
    snippet: "Agentic systems combine reasoning, tool use, and multi-step execution."
  },
  {
    title: "Evals for LLM systems",
    url: "https://example.com/evals-guide",
    snippet: "Evals should cover task success, factual grounding, and failure recovery."
  },
  {
    title: "Multi-step AI workflows",
    url: "https://example.com/multi-step-workflows",
    snippet: "Workflow state and tool execution are core parts of agent systems."
  }
];


export async function searchWeb(query: string): Promise<SearchResult[]> {
  const q = query.toLowerCase();

  if (SEARCH_MODE === "mock") {
    if (
      q.includes("agent") ||
      q.includes("agentic") ||
      q.includes("eval") ||
      q.includes("llm") ||
      q.includes("workflow") ||
      q.includes("research")
    ) {
      return DEFAULT_RESULTS;
    }

    return DEFAULT_RESULTS.slice(0, 2);
  }

  return realSearchWeb(query);
  
  
}

