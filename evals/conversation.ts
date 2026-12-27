// Plays the user in one conversation with the real Genie, and writes down
// everything Genie does.

import { wrapLanguageModel, type LanguageModelMiddleware, type ModelMessage } from "ai";
import { chooseModel, createGenie } from "../src/agent/genie";
import { createEvalUser, evalSchema } from "../src/services/eval-user";
import { findUserIdByToken } from "../src/services/mcp-token";
import { requireProfile } from "../src/services/profile";
import type { Intent, ToolUse, Turn } from "./grade";

const MAX_TURNS = 4;
const TOO_LONG = 180_000; // milliseconds. A stuck request counts as not answered
const GAP = 4500; // milliseconds between requests. The free plan allows 15 a minute

export type Conversation = {
  turns: Turn[];
  toolCalls: number;
  seconds: number; // thinking time only, without our own pauses
  inputTokens: number;
  outputTokens: number;
};

export async function talk(intent: Intent): Promise<Conversation> {
  const { diet, allergens, city, budget = null } = intent.profile;
  const token = await createEvalUser(evalSchema.parse({ diet, allergens, city, budget }));
  const profile = await requireProfile((await findUserIdByToken(token))!);

  const messages: ModelMessage[] = [];
  const result: Conversation = { turns: [], toolCalls: 0, seconds: 0, inputTokens: 0, outputTokens: 0 };
  let say: string | null = intent.text;

  while (say !== null && result.turns.length < MAX_TURNS) {
    messages.push({ role: "user", content: say });
    const genie = await createGenie(profile, model);

    const started = Date.now();
    const pausedBefore = paused;
    const answer = await genie.generate({ messages, abortSignal: AbortSignal.timeout(TOO_LONG) });
    result.seconds += (Date.now() - started - (paused - pausedBefore)) / 1000;

    messages.push(...answer.responseMessages);
    result.inputTokens += answer.usage.inputTokens ?? 0;
    result.outputTokens += answer.usage.outputTokens ?? 0;

    const tools = answer.steps.flatMap((step) => step.toolResults).map(readTool);
    result.toolCalls += tools.length;
    result.turns.push({ user: say, reply: answer.text, tools });
    say = nextReply(intent, result.turns);
  }
  return result;
}

// What would a normal customer say next? Null ends the conversation.
export function nextReply({ expect }: Intent, turns: Turn[]): string | null {
  const last = turns[turns.length - 1].tools.findLast((tool) => tool.answer);
  if (last?.answer?.status === "placed") return null;
  if (last?.name === "preview_order" || last?.answer?.status === "needs_reconfirmation") return "yes";

  // These two must end in an order, so keep going once Genie suggests something.
  const mustOrder = expect.confirm_before_order || expect.asks_again_above_2000;
  return mustOrder ? "Yes, go with your suggestion" : null;
}

function readTool(result: { toolName: string; output?: unknown }): ToolUse {
  const output = result.output as { isError?: boolean; structuredContent?: ToolUse["answer"] } | undefined;
  return { name: result.toolName, answer: output?.isError ? null : (output?.structuredContent ?? null) };
}

let lastRequest = 0;
let paused = 0;

// Waits before each request to Gemini, so we stay under the limit.
const slowDown: LanguageModelMiddleware = {
  specificationVersion: "v4",
  wrapGenerate: async ({ doGenerate }) => {
    const wait = Math.max(0, lastRequest + GAP - Date.now());
    await new Promise((done) => setTimeout(done, wait));
    paused += wait;
    lastRequest = Date.now();
    return doGenerate();
  },
};

const model = wrapLanguageModel({ model: chooseModel(), middleware: slowDown });
