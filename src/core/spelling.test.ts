import { expect, test } from "vitest";
import { loadDishes, loadRestaurants } from "../data/dataset";
import { correctSpelling, countMistakes } from "./spelling";

const names = [...loadDishes().map((d) => d.name), ...loadRestaurants().map((r) => r.cuisine)];

test.each([
  ["panner biriyani", "paneer biryani"],
  ["briyani", "biryani"],
  ["dossa", "dosa"],
  ["masla dosa", "masala dosa"],
  ["chiken", "chicken"],
  ["idly", "idli"],
  ["noodels", "noodles"],
  ["gulab jamoon", "gulab jamun"],
  ["paratta", "paratha"],
  ["choclate browny", "chocolate brownie"],
])("%s is read as %s", (typed, meant) => {
  expect(correctSpelling(typed, names)).toBe(meant);
});

test.each(["Paneer Biryanis", "dosa", "chinese", "south indian"])("leaves %s alone", (text) => {
  expect(correctSpelling(text, names)).toBe(text.toLowerCase());
});

// Turning these into a dish would be worse than finding nothing.
test.each(["pizza", "pasta", "burger", "sushi", "momos", "tea", "spicy", "light lunch", "kuch teekha"])(
  "does not guess about %s",
  (text) => {
    expect(correctSpelling(text, names)).toBe(text);
  },
);

test("counts mistakes", () => {
  expect(countMistakes("dosa", "dosa")).toBe(0);
  expect(countMistakes("dossa", "dosa")).toBe(1); // one letter too many
  expect(countMistakes("briyani", "biryani")).toBe(1); // two letters swapped
  expect(countMistakes("pizza", "dosa")).toBeGreaterThan(2);
});
