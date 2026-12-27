// Tests Genie's code with a pretend model that follows a script. This shows
// what happens even when the model behaves badly, with no cost.

import { MockLanguageModelV4 } from "ai/test";
import { beforeEach, expect, test, vi } from "vitest";
import { addToCart } from "../services/cart";
import { cancelOrder, listOrders, placeOrder } from "../services/orders";
import { previewOrder } from "../services/preview";
import { requireProfile } from "../services/profile";
import { getTaste } from "../services/taste";
import { resetDb } from "../services/test-db";
import { createGenie } from "./genie";
import { writeInstructions } from "./instructions";

vi.mock("../db/client", () => import("../services/test-db"));

beforeEach(resetDb);

type Call = [name: string, input?: object];

// Each entry is one step: the tools the pretend model calls in that step.
function scriptedModel(steps: Call[][]) {
  let step = 0;
  return new MockLanguageModelV4({
    doGenerate: async () => {
      const calls = steps[step++] ?? [];
      return {
        content: calls.length
          ? calls.map(([toolName, input = {}], i) => ({
              type: "tool-call" as const, toolCallId: `${step}-${i}`, toolName, input: JSON.stringify(input),
            }))
          : [{ type: "text" as const, text: "Done" }],
        finishReason: { unified: calls.length ? ("tool-calls" as const) : ("stop" as const), raw: undefined },
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 1, text: 1, reasoning: undefined },
        },
        warnings: [],
      };
    },
  });
}

async function runTurn(steps: Call[][]) {
  const genie = await createGenie(await requireProfile("asha"), scriptedModel(steps));
  return genie.generate({ prompt: "test" });
}

test("Genie has the 8 MCP tools and can use them", async () => {
  const result = await runTurn([[["search_restaurants", { query: "dosa" }]]]);
  expect(JSON.stringify(result.steps[0].toolResults)).toContain("SAFE");
  expect(JSON.stringify(result.steps[0].toolResults)).not.toContain("pre-approved");
});

test("a model that skips the user's yes cannot place the order", async () => {
  await addToCart("asha", "SAFE", 1);
  const { confirmationId: confirmation_id } = await previewOrder("asha");

  // The id is real, but this turn also shows a preview.
  await runTurn([[["preview_order"], ["place_order", { confirmation_id }]]]);
  expect(await listOrders("asha")).toEqual([]);
});

test("after the user replies, the order can be placed", async () => {
  await addToCart("asha", "SAFE", 1);
  const { confirmationId: confirmation_id } = await previewOrder("asha");
  await runTurn([[["place_order", { confirmation_id }]]]);
  expect(await listOrders("asha")).toHaveLength(1);
});

test("the second yes for a large order also needs a new message", async () => {
  await addToCart("asha", "COSTLY", 3);
  const { confirmationId: confirmation_id } = await previewOrder("asha");
  const again: Call = ["place_order", { confirmation_id, second_confirmation: true }];

  await runTurn([[["place_order", { confirmation_id }]], [again], [again]]);
  expect(await listOrders("asha")).toEqual([]);

  await runTurn([[again]]);
  expect(await listOrders("asha")).toHaveLength(1);
});

test("the instructions include the user's profile", async () => {
  const text = writeInstructions(await requireProfile("asha"), await getTaste("asha"));
  expect(text).toContain("Diet: veg");
  expect(text).toContain("avoid: peanut");
});

async function orderDosa() {
  await addToCart("asha", "SAFE", 1);
  const result = await placeOrder("asha", (await previewOrder("asha")).confirmationId);
  return result.status === "placed" ? result.orderId : "";
}

test("Genie learns from past orders, but not from cancelled ones", async () => {
  await orderDosa();
  await cancelOrder("asha", await orderDosa());
  expect((await getTaste("asha")).usualDishes).toEqual([]);

  await orderDosa();
  const text = writeInstructions(await requireProfile("asha"), await getTaste("asha"));
  expect(text).toContain("Dishes: Dosa");
});

test("one user's taste never reaches another", async () => {
  await orderDosa();
  await orderDosa();
  expect((await getTaste("ravi")).usualDishes).toEqual([]);
});
