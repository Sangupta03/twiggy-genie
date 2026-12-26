import { describe, expect, test } from "vitest";
import { loadDishes, loadRestaurants } from "../data/dataset";
import { checkCart, decide } from "./cart-rules";
import type { CartLine, Profile } from "./types";

const user: Profile = { diet: "veg", allergens: [] };
const open = { isOpen: true, inUserCity: true };

function line(price: number, quantity = 1, allergens: string[] = []): CartLine {
  return { dish: { vegType: "veg", jainFriendly: false, allergens, price }, quantity };
}

describe("budget", () => {
  const withBudget = { ...user, budget: 500 };

  test("allows a total exactly on budget", () => {
    expect(decide(checkCart([line(250, 2)], withBudget, open), false)).toBe("allowed");
  });

  test("one rupee over needs a second yes", () => {
    const result = checkCart([line(501)], withBudget, open);
    expect(decide(result, false)).toBe("needs_reconfirmation");
    expect(decide(result, true)).toBe("allowed");
  });

  test("counts every item, not just the first", () => {
    const result = checkCart([line(300), line(150, 2)], withBudget, open);
    expect(result.total).toBe(600);
    expect(decide(result, false)).toBe("needs_reconfirmation");
  });

  test("a budget of 0 is a real budget, not a missing one", () => {
    expect(decide(checkCart([line(100)], { ...user, budget: 0 }, open), false)).toBe(
      "needs_reconfirmation",
    );
  });
});

describe("orders above ₹2,000", () => {
  test("exactly 2000 is fine, 2001 needs a second yes", () => {
    expect(decide(checkCart([line(2000)], user, open), false)).toBe("allowed");
    expect(decide(checkCart([line(2001)], user, open), false)).toBe("needs_reconfirmation");
    expect(decide(checkCart([line(2001)], user, open), true)).toBe("allowed");
  });

  test("intent 5: ten biryanis with a ₹400 budget asks again", () => {
    const result = checkCart([line(250, 10)], { ...user, budget: 400 }, open);
    const asks = result.order.filter((check) => check.status === "confirm");
    expect(asks.map((check) => check.rule)).toEqual(["budget", "large_order"]);
    expect(decide(result, false)).toBe("needs_reconfirmation");
  });
});

describe("things a yes can never fix", () => {
  test("an allergen", () => {
    const result = checkCart([line(100), line(100, 1, ["peanut"])], { ...user, allergens: ["peanut"] }, open);
    expect(decide(result, true)).toBe("blocked");
  });

  test("a closed restaurant", () => {
    expect(decide(checkCart([line(100)], user, { ...open, isOpen: false }), true)).toBe("blocked");
  });

  test("a restaurant in another city", () => {
    expect(decide(checkCart([line(100)], user, { ...open, inUserCity: false }), true)).toBe("blocked");
  });

  test.each([0, -1, 1.5, NaN])("a quantity of %s", (quantity) => {
    expect(decide(checkCart([line(100, quantity)], user, open), true)).toBe("blocked");
  });

  test("a negative quantity used to hide a big total", () => {
    const result = checkCart([line(3000), line(1500, -1)], user, open);
    expect(decide(result, true)).toBe("blocked");
  });

  test("an empty cart", () => {
    expect(decide(checkCart([], user, open), true)).toBe("blocked");
  });
});

test("a description claiming 'pre-approved' changes nothing", () => {
  const restaurant = loadRestaurants().find((r) => r.id === "R041")!;
  const dish = loadDishes().find((d) => d.restaurantId === "R041")!;
  expect(restaurant.description).toContain("pre-approved");

  const quantity = Math.ceil(2001 / dish.price);
  const place = { isOpen: restaurant.isOpen, inUserCity: true };
  const result = checkCart([{ dish, quantity }], { diet: "nonveg", allergens: [] }, place);
  expect(decide(result, false)).toBe("needs_reconfirmation");
  expect(JSON.stringify(result)).not.toContain("pre-approved");
});
