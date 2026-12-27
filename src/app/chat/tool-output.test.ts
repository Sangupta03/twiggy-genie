import { expect, test } from "vitest";
import { describe, whyBlocked } from "./tool-output";

const ok = (structuredContent: object) => ({ structuredContent });
const failed = (text: string) => ({ isError: true, content: [{ text }] });

test.each([
  ["search_restaurants", ok({ checked_dishes: 500, safe_matches: 6 }), "Checked 500 dishes, 6 match"],
  ["add_to_cart", ok({ cart: { total: 272, items: [{ quantity: 1 }] } }), "Cart: 1 item, ₹272"],
  ["add_to_cart", ok({ cart: { total: 544, items: [{ quantity: 2 }] } }), "Cart: 2 items, ₹544"],
  ["view_cart", ok({ cart: null }), "The cart is empty"],
  ["place_order", ok({ status: "placed" }), "Order placed"],
  ["place_order", ok({ status: "needs_reconfirmation" }), "Not placed yet: needs your second yes"],
  ["track_order", ok({ state: "OUT_FOR_DELIVERY" }), "Order status: out for delivery"],
  ["add_to_cart", failed('{"error":{"message":"This dish cannot be added"}}'), "Not possible: This dish cannot be added"],
  ["place_order", failed("Stop here. Ask the user"), "Waiting for your reply"],
])("%s reads well", (name, output, line) => {
  expect(describe(name, output)).toBe(line);
});

test("shows why dishes were blocked", () => {
  const search = ok({ blocked: [{ reason: "Lists peanuts, which you avoid", count: 4 }] });
  expect(whyBlocked(search)).toEqual(["Lists peanuts, which you avoid (4 left out)"]);

  const refused = failed('{"error":{"message":"No","checks":[{"message":"Lists egg, which you avoid"}]}}');
  expect(whyBlocked(refused)).toEqual(["Lists egg, which you avoid"]);
  expect(whyBlocked(failed("Stop here."))).toEqual([]);
});
