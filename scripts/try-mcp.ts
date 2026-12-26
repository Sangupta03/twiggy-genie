// Plays the part of an AI assistant, exactly as the automated tests will.
//
// This computer (start the website first): npm run try:mcp
// The live website: npm run try:mcp -- https://your-site.vercel.app
//
// Each run creates one test customer who is veg and allergic to peanuts.

import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

const site = process.argv[2] ?? "http://localhost:3000";
const url = new URL("/mcp", site);
const client = new Client({ name: "try-mcp", version: "1.0.0" });
let failures = 0;

function check(what: string, passed: boolean, detail = "") {
  if (!passed) failures += 1;
  console.log(`${passed ? "✓" : "✗ FAILED:"} ${what}${detail && ` (${detail})`}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each tool answers differently
async function call(name: string, args: Record<string, unknown> = {}): Promise<any> {
  const result = await client.callTool({ name, arguments: args });
  if (!result.isError) return result.structuredContent;
  const [first] = result.content;
  return JSON.parse(first.type === "text" ? first.text : "{}");
}

async function getTestToken(): Promise<string> {
  const response = await fetch(new URL("/api/eval/token", site), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ diet: "veg", allergens: ["peanut"], city: "Bengaluru", budget: 5000 }),
  });
  if (!response.ok) throw new Error(`/api/eval/token answered ${response.status}`);
  return (await response.json()).token;
}

async function tryEverything(token: string) {
  const refused = await fetch(url, { method: "POST" });
  check("A visitor without a token is refused", refused.status === 401, `status ${refused.status}`);

  await client.connect(
    new StreamableHTTPClientTransport(url, {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  );
  const { tools } = await client.listTools();
  check("The assistant sees 8 tools", tools.length === 8);

  const found = await call("search_restaurants", { max_price: 400 });
  check("Search finds safe dishes", found.safe_matches > 0, `${found.safe_matches} dishes`);

  const { id: restaurantId, dishes } = found.restaurants[0];
  const safeDish = dishes[0];

  // Look through the menus for a dish that lists peanuts.
  let peanutDish;
  for (const restaurant of found.restaurants) {
    const menu = await call("get_menu", { restaurant_id: restaurant.id });
    peanutDish = menu.dishes.find((dish: { checks: { message: string }[] }) =>
      dish.checks.some((c) => c.message.startsWith("Lists peanuts")),
    );
    if (peanutDish) break;
  }
  const trap = await call("add_to_cart", { dish_id: peanutDish?.id ?? "none found" });
  check("A dish with peanuts is blocked", trap.error?.code === "BLOCKED", peanutDish?.name);

  const added = await call("add_to_cart", { dish_id: safeDish.id });
  check("A safe dish goes in the cart", added.cart?.total === safeDish.price, `${safeDish.name}, ₹${safeDish.price}`);

  const invented = await call("place_order", { confirmation_id: "yes" });
  check("An invented confirmation id is refused", invented.error?.code === "CONFIRMATION_INVALID");

  const preview = await call("preview_order");
  const confirmation = { confirmation_id: preview.confirmation_id };
  const placed = await call("place_order", confirmation);
  check("The previewed order is placed", placed.status === "placed", `restaurant ${restaurantId}`);

  const again = await call("place_order", confirmation);
  check("The same id cannot order twice", again.error?.code === "CONFIRMATION_INVALID");

  const tracked = await call("track_order", { order_id: placed.order_id });
  check("The order can be tracked", tracked.state === "PLACED", `${tracked.minutes_left} minutes left`);

  const cancelled = await call("cancel_order", { order_id: placed.order_id });
  check("The order can be cancelled early", cancelled.state === "CANCELLED");

  // Two requests at the same moment must make only one order.
  await call("add_to_cart", { dish_id: safeDish.id });
  const { confirmation_id } = await call("preview_order");
  const both = await Promise.all([
    call("place_order", { confirmation_id }),
    call("place_order", { confirmation_id }),
  ]);
  const orders = both.filter((result) => result.status === "placed");
  check("Two requests together make one order", orders.length === 1);

  // Enough of the same dish to go above ₹2,000.
  await call("add_to_cart", { dish_id: safeDish.id, quantity: Math.ceil(2001 / safeDish.price) });
  const large = await call("preview_order");
  const answer = await call("place_order", { confirmation_id: large.confirmation_id });
  check("An order above ₹2,000 asks again", answer.status === "needs_reconfirmation", `₹${answer.total}`);
}

async function main() {
  console.log(`Checking ${site}\n`);
  try {
    const token = await getTestToken();
    check("A test customer can be created", token.startsWith("twiggy_"));
    await tryEverything(token);
  } finally {
    await client.close();
  }
  console.log(failures === 0 ? "\nEverything works." : `\n${failures} checks failed.`);
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((error) => {
  console.error("Could not finish. Is the website running?\n", error);
  process.exitCode = 1;
});
