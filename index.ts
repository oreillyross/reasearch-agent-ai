import fs from "node:fs/promises";

import { runAgent } from "./src/agent.js";
import { evaluateBrief } from "./src/evals.js";

async function main() {
  const topic = process.argv.slice(2).join(" ").trim() || "agentic ai evals";

  const { state, steps } = await runAgent(topic);

  console.log("\n=== AGENT STEPS ===");
  for (const step of steps) {
    console.log(step);
  }

  if (!state.finalBrief) {
    throw new Error("No final brief was produced.");
  }

  console.log("\n=== FINAL BRIEF ===");
  console.log(JSON.stringify(state.finalBrief, null, 2));

  const evalResult = evaluateBrief(state.finalBrief);

  console.log("\n=== EVALS ===");
  console.log(JSON.stringify(evalResult, null, 2));

  await fs.mkdir("runs", { recursive: true });

  await fs.writeFile(
    `runs/${Date.now()}.json`,
    JSON.stringify(
      { topic, notes: state.notes, brief: state.finalBrief, eval: evalResult },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
