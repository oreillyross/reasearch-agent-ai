import OpenAI from "openai";
import { z } from "zod";
import { buildPlannerPrompt, SYSTEM_PROMPT } from "./prompts.js";
import { briefSchema } from "./types/schema.js";
import {fetchPage} from "./tools/retrieval.js";
import {searchWeb} from "./tools/retrieval.js"
import {extractText} from "./tools/extractText.js"
import type { AgentState, Brief } from "./types";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const plannerDecisionSchema = z.object({
  action: z.enum(["search_web", "finalize_brief"]),
  query: z.string().nullable(),
  brief: briefSchema.nullable(),
});

export async function runAgent(topic: string): Promise<{
  state: AgentState;
  steps: string[];
}> {
  const state: AgentState = {
    topic,
    notes: [],
    searchHistory: [],
    visitedUrls: [],
  };

  const steps: string[] = [];

  for (let i = 0; i < 6; i++) {

    console.log(`\n--- LOOP ${i + 1} ---`);
    console.log("notes:", state.notes.length);
    console.log("searchHistory:", state.searchHistory);
    console.log("visitedUrls:", state.visitedUrls.length);
    const plannerInput = buildPlannerPrompt(state);

    const response = await client.responses.create({
      model: "gpt-4o",
      input: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: plannerInput },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "planner_decision",
          schema: {
            type: "object",
            properties: {
              action: {
                type: "string",
                enum: ["search_web", "finalize_brief"],
              },
              query: {
                type: ["string", "null"],
              },
              brief: {
                type: ["object", "null"],
                properties: {
                  topic: { type: "string" },
                  executiveSummary: { type: "string" },
                  claims: {
                    type: "array",
                    minItems: 3,
                    maxItems: 8,
                    items: {
                      type: "object",
                      properties: {
                        claim: { type: "string" },
                        evidence: {
                          type: "array",
                          minItems: 1,
                          items: {
                            type: "object",
                            properties: {
                              sourceUrl: { type: "string" },
                              snippet: { type: "string" },
                            },
                            required: ["sourceUrl", "snippet"],
                            additionalProperties: false,
                          },
                        },
                        confidence: {
                          type: "string",
                          enum: ["low", "medium", "high"],
                        },
                      },
                      required: ["claim", "evidence", "confidence"],
                      additionalProperties: false,
                    },
                  },
                  openQuestions: {
                    type: "array",
                    items: { type: "string" },
                  },
                  nextVerificationSteps: {
                    type: "array",
                    items: { type: "string" },
                  },
                },
                required: [
                  "topic",
                  "executiveSummary",
                  "claims",
                  "openQuestions",
                  "nextVerificationSteps",
                ],
                additionalProperties: false,
              },
            },
            required: ["action", "query", "brief"],
            additionalProperties: false,
          },
          strict: true,
        },
      },
    });

    const raw = response.output_text;
    const parsed = plannerDecisionSchema.parse(JSON.parse(raw));

    if (parsed.action === "search_web") {
      const query = parsed.query;

      if (!query) {
        throw new Error("Planner returned search_web without query");
      }
      steps.push(`STEP ${i + 1}: search_web("${parsed.query}")`);
      state.searchHistory.push(query);

      const results = await searchWeb(query);

      for (const result of results.slice(0, 3)) {
        if (state.visitedUrls.includes(result.url)) continue;

        const page = await fetchPage(result.url);
        const text = await extractText(page);

        state.visitedUrls.push(result.url);
        state.notes.push({
          url: result.url,
          title: result.title,
          text,
        });
      }

      continue;
    }

    if (parsed.action === "finalize_brief") {
      const brief: Brief = briefSchema.parse(parsed.brief);
      state.finalBrief = brief;
      steps.push(`STEP ${i + 1}: finalize_brief`);
      return { state, steps };
    }
  }

  throw new Error("Agent hit max iterations without finalizing.");
}
