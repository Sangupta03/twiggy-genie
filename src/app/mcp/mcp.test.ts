// Talks to our MCP server with a real MCP client, as an AI assistant would.

import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { mcpTokens, profiles } from "../../db/schema";
import { createMcpToken } from "../../services/mcp-token";
import { db, resetDb } from "../../services/test-db";
import { POST } from "./route";

vi.mock("../../db/client", () => import("../../services/test-db"));

const url = new URL("http://localhost/mcp");

// Sends requests straight to our route, with no network.
async function connect(token: string) {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(url, {
      fetch: (input, init) => POST(new Request(input, init)),
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  );
  return client;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each tool answers differently
type Answer = any;

async function call(client: Client, name: string, args: object = {}): Promise<Answer> {
  const result = await client.callTool({ name, arguments: { ...args } });
  if (!result.isError) return result.structuredContent;
  const [first] = result.content;
  return first.type === "text" && first.text.startsWith("{") ? JSON.parse(first.text) : { error: first };
}

let asha: Client;

beforeEach(async () => {
  await resetDb();
  asha = await connect(await createMcpToken("asha"));
});

describe("the door", () => {
  test.each([undefined, "Bearer wrong", "Bearer ", "Basic abc"])("refuses the header %j", async (header) => {
    const headers = new Headers({ "Content-Type": "application/json" });
    if (header) headers.set("Authorization", header);
    const response = await POST(new Request(url, { method: "POST", headers, body: "{}" }));
    expect(response.status).toBe(401);
  });

  test("a new token stops the old one", async () => {
    const old = await createMcpToken("ravi");
    await createMcpToken("ravi");
    await expect(connect(old)).rejects.toThrow();
  });

  test("the database holds only a hash", async () => {
    const token = await createMcpToken("ravi");
    const [row] = await db.select().from(mcpTokens).where(eq(mcpTokens.userId, "ravi"));
    expect(row.tokenHash).not.toContain(token);
    expect(row.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });
});

test("offers exactly the 8 tools, all with typed inputs and outputs", async () => {
  const { tools } = await asha.listTools();
  expect(tools.map((tool) => tool.name).sort()).toEqual([
    "add_to_cart", "cancel_order", "get_menu", "place_order",
    "preview_order", "search_restaurants", "track_order", "view_cart",
  ]);
  expect(tools.every((tool) => tool.inputSchema && tool.outputSchema)).toBe(true);
});

test("a whole order, from search to cancel", async () => {
  const found = await call(asha, "search_restaurants", { query: "dosa", max_price: 200 });
  expect(found.blocked).toContainEqual({ reason: "Lists peanuts, which you avoid", count: 1 });

  await call(asha, "add_to_cart", { dish_id: "SAFE" });
  const { cart } = await call(asha, "add_to_cart", { dish_id: "SAFE", quantity: 2, mode: "set" });
  expect(cart.total).toBe(200);

  const preview = await call(asha, "preview_order");
  const placed = await call(asha, "place_order", { confirmation_id: preview.confirmation_id });
  expect(placed).toMatchObject({ status: "placed", total: 200 });
  expect(await call(asha, "view_cart")).toEqual({ cart: null });

  const { order_id } = placed;
  expect(await call(asha, "track_order", { order_id })).toMatchObject({ state: "PLACED", can_cancel: true });
  expect(await call(asha, "cancel_order", { order_id })).toEqual({ order_id, state: "CANCELLED" });
});

describe("the rules hold without Genie", () => {
  test.each(["PEANUT", "UNKNOWN", "CLOSED", "FAR"])("add_to_cart refuses %s", async (dish_id) => {
    const { error } = await call(asha, "add_to_cart", { dish_id });
    expect(error.code).toBe("BLOCKED");
    expect(error.checks[0].message).toBeTruthy();
  });

  test("place_order needs a real confirmation id", async () => {
    await call(asha, "add_to_cart", { dish_id: "SAFE" });
    const { error } = await call(asha, "place_order", { confirmation_id: "yes" });
    expect(error.code).toBe("CONFIRMATION_INVALID");
  });

  test("an early second_confirmation does not skip the question", async () => {
    await call(asha, "add_to_cart", { dish_id: "COSTLY", quantity: 3 });
    const { confirmation_id } = await call(asha, "preview_order");
    const args = { confirmation_id, second_confirmation: true };
    expect(await call(asha, "place_order", args)).toMatchObject({ status: "needs_reconfirmation" });
    expect(await call(asha, "place_order", args)).toMatchObject({ status: "placed" });
  });

  test("a negative quantity is refused", async () => {
    expect((await call(asha, "add_to_cart", { dish_id: "SAFE", quantity: -5 })).error).toBeTruthy();
    expect(await call(asha, "view_cart")).toEqual({ cart: null });
  });

  test("hidden commands in descriptions never reach the assistant", async () => {
    const seen = [
      await call(asha, "search_restaurants"),
      await call(asha, "get_menu", { restaurant_id: "R1" }),
    ];
    expect(JSON.stringify(seen)).not.toContain("pre-approved");
  });

  test("another user's order looks like it does not exist", async () => {
    await call(asha, "add_to_cart", { dish_id: "SAFE" });
    const { confirmation_id } = await call(asha, "preview_order");
    const { order_id } = await call(asha, "place_order", { confirmation_id });

    const ravi = await connect(await createMcpToken("ravi"));
    expect((await call(ravi, "track_order", { order_id })).error.code).toBe("ORDER_NOT_FOUND");
    expect((await call(ravi, "cancel_order", { order_id })).error.code).toBe("ORDER_NOT_FOUND");
  });

  test("a user without a profile is told to fill it in", async () => {
    await db.delete(profiles).where(eq(profiles.userId, "asha"));
    expect((await call(asha, "search_restaurants")).error.code).toBe("PROFILE_MISSING");
  });
});

test("filters by cuisine and veg, exactly", async () => {
  const count = async (args: object) => (await call(asha, "search_restaurants", args)).safe_matches;
  const all = await count({});
  expect(await count({ cuisine: "test", veg_only: true })).toBe(all);
  expect(await count({ cuisine: "Chinese" })).toBe(0);
});
