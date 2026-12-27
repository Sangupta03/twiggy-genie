import { expect, test } from "vitest";
import { mealAt, mealNow } from "./meal-time";

test.each([
  [0, "late night"], [4, "late night"], [5, "breakfast"], [10, "breakfast"], [11, "lunch"],
  [15, "lunch"], [16, "snacks"], [19, "dinner"], [22, "dinner"], [23, "late night"],
])("at %s o'clock it is time for %s", (hour, meal) => {
  expect(mealAt(hour)).toBe(meal);
});

test("uses Indian time, wherever the server is", () => {
  expect(mealNow(new Date("2026-12-27T03:00:00Z"))).toBe("breakfast"); // 8:30 am in India
  expect(mealNow(new Date("2026-12-27T14:30:00Z"))).toBe("dinner"); // 8 pm in India
});
