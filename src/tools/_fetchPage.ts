const SEARCH_MODE = process.env.SEARCH_MODE ?? "mock";
// "mock" | "real"

const MOCK_PAGES: Record<string, string> = {
  "https://example.com/agentic-ai-overview":
    `Agentic AI systems are more than single-turn text generation.
     They can choose actions, use tools, and maintain state over multiple steps.
     This makes them suitable for tasks such as research, planning, and orchestration.`,

  "https://example.com/evals-guide":
    `Evals for LLM systems often include deterministic checks such as schema validity,
     citation presence, and length constraints, plus model-graded checks for coherence,
     factual grounding, and completeness.`,

  "https://example.com/multi-step-workflows":
    `Multi-step AI workflows benefit from explicit state, retries, and intermediate
     observations. Failures should be tracked so agents can recover rather than loop.`
};

export async function fetchPage(url: string): Promise<string> {
  if (SEARCH_MODE === "mock") {
  return MOCK_PAGES[url] ?? "";
 
  }
  return realFetchPage(url);
}