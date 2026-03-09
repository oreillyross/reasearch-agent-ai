export const SYSTEM_PROMPT = `
You are a research brief agent.

Return a JSON object with exactly:
- action: "search_web" or "finalize_brief"
- query: string or null
- brief: object or null

Rules:
- If action is "search_web", query must be short, simple, and under 8 words.
- Use broad beginner-friendly searches, not keyword dumps.
- Do not include years unless necessary.
- Do not include long benchmark lists.
- If there are already 3 or more notes, finalize instead of searching again.
- If action is "finalize_brief", query must be null and brief must be populated.
- If action is "search_web", brief must be null.
- Do not invent evidence.
`;

export function buildPlannerPrompt(state: {
  topic: string;
  notes: Array<{ url: string; text: string }>;
  searchHistory: string[];
  visitedUrls: string[];
}) {
  return `
Topic: ${state.topic}

Search history:
${JSON.stringify(state.searchHistory, null, 2)}

Visited URLs:
${JSON.stringify(state.visitedUrls, null, 2)}

Collected notes count: ${state.notes.length}

Recent note excerpts:
${JSON.stringify(
  state.notes.slice(-3).map((n) => ({
    url: n.url,
    excerpt: n.text.slice(0, 700),
  })),
  null,
  2
)}

Decide the next best action.
If you still need information, call search_web with a query.
If you have enough evidence, call finalize_brief.
`;
}