import OpenAI from "openai";
import * as cheerio from "cheerio";
import { z } from "zod";
import type { SearchResult, SourceType } from "../types";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SEARCH_MODE = process.env.SEARCH_MODE ?? "mock";

const DEFAULT_RESULTS: SearchResult[] = [
  {
    title: "Agentic AI overview",
    url: "https://example.com/agentic-ai-overview",
    snippet: "Agentic systems combine reasoning, tool use, and multi-step execution.",
    domain: "example.com",
  },
  {
    title: "Evals for LLM systems",
    url: "https://example.com/evals-guide",
    snippet: "Evals should cover task success, factual grounding, and failure recovery.",
    domain: "example.com",
  },
  {
    title: "Multi-step AI workflows",
    url: "https://example.com/multi-step-workflows",
    snippet: "Workflow state and tool execution are core parts of agent systems.",
    domain: "example.com",
  },
];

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
     observations. Failures should be tracked so agents can recover rather than loop.`,
};

const searchResultsSchema = z.object({
  results: z.array(
    z.object({
      title: z.string().min(1),
      url: z.string().url(),
      snippet: z.string().min(1),
      domain: z.string().min(1),
    })
  ).min(1).max(5),
});

function classifySourceType(url: string): SourceType {
  const host = new URL(url).hostname.toLowerCase();

  if (
    host.includes("openai.com") ||
    host.includes("anthropic.com") ||
    host.includes("google.com") ||
    host.includes("microsoft.com")
  ) {
    return "official";
  }

  if (host.includes("docs.") || host.includes("documentation")) {
    return "docs";
  }

  if (
    host.includes("reuters.com") ||
    host.includes("ft.com") ||
    host.includes("nytimes.com") ||
    host.includes("theverge.com")
  ) {
    return "news";
  }

  if (host.includes("substack.com") || host.includes("medium.com")) {
    return "blog";
  }

  return "unknown";
}

async function mockSearchWeb(query: string): Promise<SearchResult[]> {
  const q = query.toLowerCase();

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

async function mockFetchPage(url: string): Promise<string> {
  return MOCK_PAGES[url] ?? "";
}

async function realSearchWeb(query: string): Promise<SearchResult[]> {
  const response = await client.responses.create({
    model: "gpt-5",
    input: [
      {
        role: "system",
        content:
          "Use web search to find relevant sources. Return only a JSON object matching the schema.",
      },
      {
        role: "user",
        content: `
Find up to 5 relevant web results for this topic: "${query}"

Requirements:
- Prefer official docs, primary sources, papers, or reputable explainers.
- Keep results broad but relevant.
- Return title, url, snippet, and domain.
- Avoid duplicates.
        `.trim(),
      },
    ],
    tools: [{ type: "web_search_preview" }],
    text: {
      format: {
        type: "json_schema",
        name: "search_results",
        schema: {
          type: "object",
          properties: {
            results: {
              type: "array",
              minItems: 1,
              maxItems: 5,
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  url: { type: "string" },
                  snippet: { type: "string" },
                  domain: { type: "string" },
                },
                required: ["title", "url", "snippet", "domain"],
                additionalProperties: false,
              },
            },
          },
          required: ["results"],
          additionalProperties: false,
        },
        strict: true,
      },
    },
  });

  const parsed = searchResultsSchema.parse(JSON.parse(response.output_text));

  return parsed.results.map((r) => ({
    ...r,
    domain: r.domain ?? new URL(r.url).hostname,
  }));
}

function cleanTextFromHtml(html: string): string {
  const $ = cheerio.load(html);

  $("script, style, noscript, svg, iframe, nav, footer, header, form").remove();

  const title = $("title").first().text().trim();
  const bodyText = $("body").text().replace(/\s+/g, " ").trim();

  return [title, bodyText].filter(Boolean).join("\n\n").trim();
}

async function realFetchPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "research-brief-agent/0.1",
      Accept: "text/html,application/xhtml+xml",
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) {
    return "";
  }

  const html = await res.text();
  return cleanTextFromHtml(html);
}

export async function searchWeb(query: string): Promise<SearchResult[]> {
  if (SEARCH_MODE === "mock") {
    return mockSearchWeb(query);
  }

  return realSearchWeb(query);
}

export async function fetchPage(url: string): Promise<string> {
  if (SEARCH_MODE === "mock") {
    return mockFetchPage(url);
  }

  return realFetchPage(url);
}

export function inferSourceType(url: string) {
  return classifySourceType(url);
}