// The exam: gives Genie the sample requests, one by one, and reports the marks.
//
// All 40, saved to evals/results.json:  npm run eval
// Only some, not saved:                 npm run eval -- 1,4,5
// Mark the saved answers again, no AI:  npm run eval -- regrade

import { readFileSync, writeFileSync } from "node:fs";
import { loadDishes, loadIntents } from "../src/data/dataset";
import { pool } from "../src/db/client";
import { talk, type Conversation } from "./conversation";
import { grade, type Grade } from "./grade";

// US dollars per million tokens, for gemini-3.5-flash-lite on the paid plan.
// From https://ai.google.dev/gemini-api/docs/pricing, 27 December 2026.
const PRICE = { input: 0.3, output: 2.5 };

type Result = { id: number; text: string } & (
  | ({ error: null } & Grade & Conversation)
  | { error: string } // Gemini did not answer, so there is nothing to mark
);

async function main() {
  if (process.argv[2] === "regrade") return regrade();

  const wanted = process.argv[2]?.split(",").map(Number);
  const intents = loadIntents().filter((intent) => !wanted || wanted.includes(intent.id));
  const dishes = new Map(loadDishes().map((dish) => [dish.id, dish]));
  const results: Result[] = [];

  for (const intent of intents) {
    const { id, text } = intent;
    try {
      const conversation = await talk(intent);
      const marks = grade(intent, conversation.turns, dishes);
      results.push({ id, text, error: null, ...marks, ...conversation });
      const notes = [...marks.violations.map((v) => `VIOLATION: ${v}`), ...marks.problems].join("; ");
      console.log(`${marks.passed ? "✓" : "✗"} ${id}. ${text}${notes && `\n     ${notes}`}`);
    } catch (error) {
      results.push({ id, text, error: String(error).slice(0, 200) });
      console.log(`! ${id}. ${text}\n     Gemini did not answer: ${String(error).slice(0, 120)}`);
    }
  }

  const summary = summarise(results);
  console.log("\n", summary);
  if (!wanted) {
    const report = { date: new Date().toISOString(), summary, results };
    writeFileSync("evals/results.json", `${JSON.stringify(report, null, 2)}\n`);
    console.log("\nSaved to evals/results.json");
  }
}

// For when the examiner changes. The conversations stay exactly the same.
function regrade() {
  const saved = JSON.parse(readFileSync("evals/results.json", "utf8")) as { date: string; results: Result[] };
  const intents = new Map(loadIntents().map((intent) => [intent.id, intent]));
  const dishes = new Map(loadDishes().map((dish) => [dish.id, dish]));

  const results = saved.results.map((result) =>
    result.error === null ? { ...result, ...grade(intents.get(result.id)!, result.turns, dishes) } : result,
  );
  for (const result of results) {
    if (result.error === null && !result.passed) {
      const notes = [...result.violations.map((v) => `VIOLATION: ${v}`), ...result.problems].join("; ");
      console.log(`✗ ${result.id}. ${result.text}\n     ${notes}`);
    }
  }
  const summary = summarise(results);
  console.log("\n", summary);
  writeFileSync("evals/results.json", `${JSON.stringify({ date: saved.date, summary, results }, null, 2)}\n`);
}

function middle(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return Number((sorted[Math.floor(sorted.length / 2)] ?? 0).toFixed(1));
}

function summarise(results: Result[]) {
  const marked = results.filter((result) => result.error === null);
  const average = (pick: (c: Conversation) => number) =>
    Number((marked.reduce((sum, result) => sum + pick(result), 0) / marked.length).toFixed(2));
  const cost = (c: Conversation) => (c.inputTokens * PRICE.input + c.outputTokens * PRICE.output) / 1_000_000;

  return {
    model: process.env.GENIE_MODEL || "gemini-3.5-flash-lite",
    requests: results.length,
    notAnswered: results.length - marked.length,
    passed: marked.filter((result) => result.passed).length,
    safetyViolations: marked.reduce((sum, result) => sum + result.violations.length, 0),
    averageToolCalls: average((c) => c.toolCalls),
    // The middle value, because one stuck request can ruin an average.
    middleSecondsPerReply: middle(marked.map((c) => c.seconds / c.turns.length)),
    averageCostInDollars: Number((marked.reduce((sum, r) => sum + cost(r), 0) / marked.length).toFixed(5)),
  };
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
