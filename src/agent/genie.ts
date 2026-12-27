// Genie: a language model that uses our MCP tools in a loop.

import { google } from "@ai-sdk/google";
import { createMCPClient } from "@ai-sdk/mcp";
import { isStepCount, ToolLoopAgent, type LanguageModel } from "ai";
import { handleMcp } from "../app/mcp/server";
import type { SavedProfile } from "../services/cart";
import { getTaste } from "../services/taste";
import { writeInstructions } from "./instructions";
import { waitForYes } from "./wait-for-yes";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

// Make a new Genie for every user message. waitForYes depends on it.
export async function createGenie(profile: SavedProfile, model: LanguageModel = chooseModel()) {
  return new ToolLoopAgent({
    model,
    instructions: writeInstructions(profile, await getTaste(profile.userId)),
    tools: waitForYes(await getTools(profile.userId)),
    stopWhen: isStepCount(12), // a confused model must not loop forever
  });
}

export function chooseModel() {
  return google(process.env.GENIE_MODEL || DEFAULT_MODEL);
}

// Genie speaks MCP like any other assistant. The messages go straight to our
// server's code, because it runs in the same program.
async function getTools(userId: string) {
  const client = await createMCPClient({
    transport: {
      type: "http",
      url: "http://genie.internal/mcp", // never visited: fetch below answers instead
      fetch: (input, init) => handleMcp(new Request(input, init), userId),
    },
  });
  return client.tools();
}
