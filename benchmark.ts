import fs from "node:fs/promises";
import path from "node:path";
import { runAgent } from "./src/agent.js";
import { evaluateBrief } from "./src/evals.js";

type BenchmarkCase = string;

type BenchmarkRunResult = {
  topic: string;
  ok: boolean;
  steps: string[];
  eval: {
    schemaValid: boolean;
    claimCount: number;
    citationCoverage: number;
    uniqueSourceCount: number;
    passed: boolean;
  } | null;
  error: string | null;
  brief: unknown | null;
};

async function loadTopics(): Promise<BenchmarkCase[]> {
  const filePath = path.join(process.cwd(), "bench", "topics.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed) || !parsed.every((x) => typeof x === "string")) {
    throw new Error("bench/topics.json must be a JSON array of strings");
  }

  return parsed;
}

async function main() {
  const topics = await loadTopics();
  const results: BenchmarkRunResult[] = [];

  console.log(`Running benchmark on ${topics.length} topics...\n`);

  for (let i = 0; i < topics.length; i++) {
    const topic = topics[i];
    console.log(`=== [${i + 1}/${topics.length}] ${topic} ===`);

    try {
      const { state, steps } = await runAgent(topic);

      if (!state.finalBrief) {
        throw new Error("Agent returned no final brief");
      }

      const evalResult = evaluateBrief(state.finalBrief);

      results.push({
        topic,
        ok: true,
        steps,
        eval: evalResult,
        error: null,
        brief: state.finalBrief,
      });

      console.log(`passed: ${evalResult.passed}`);
      console.log(`claims: ${evalResult.claimCount}`);
      console.log(`unique sources: ${evalResult.uniqueSourceCount}`);
      console.log("");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown benchmark error";

      results.push({
        topic,
        ok: false,
        steps: [],
        eval: null,
        error: message,
        brief: null,
      });

      console.log(`failed: ${message}\n`);
    }
  }

  const successful = results.filter((r) => r.ok && r.eval);
  const passed = successful.filter((r) => r.eval?.passed).length;

  const avgClaimCount =
    successful.length === 0
      ? 0
      : successful.reduce((sum, r) => sum + (r.eval?.claimCount ?? 0), 0) /
        successful.length;

  const avgCitationCoverage =
    successful.length === 0
      ? 0
      : successful.reduce(
          (sum, r) => sum + (r.eval?.citationCoverage ?? 0),
          0
        ) / successful.length;

  const avgUniqueSourceCount =
    successful.length === 0
      ? 0
      : successful.reduce(
          (sum, r) => sum + (r.eval?.uniqueSourceCount ?? 0),
          0
        ) / successful.length;

  const summary = {
    totalTopics: topics.length,
    successfulRuns: successful.length,
    failedRuns: results.length - successful.length,
    passedRuns: passed,
    passRate: successful.length === 0 ? 0 : passed / successful.length,
    avgClaimCount,
    avgCitationCoverage,
    avgUniqueSourceCount,
  };

  console.log("=== BENCHMARK SUMMARY ===");
  console.log(JSON.stringify(summary, null, 2));

  await fs.mkdir(path.join(process.cwd(), "runs"), { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outputPath = path.join(
    process.cwd(),
    "runs",
    `benchmark-${timestamp}.json`
  );

  await fs.writeFile(
    outputPath,
    JSON.stringify(
      {
        summary,
        results,
      },
      null,
      2
    ),
    "utf-8"
  );

  console.log(`\nSaved benchmark results to ${outputPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});