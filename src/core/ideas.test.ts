import { expect, test } from "vitest";
import { pickCravings, pickIdeas } from "./ideas";
import { mealAt } from "./meal-time";

test("offers a dosa only where someone sells one", () => {
  const orders = (names: string[]) => pickIdeas("lunch", names).map((idea) => idea.order);
  expect(orders(["Masala Dosa (Large)"])).toContain("Masala dosa for two");
  expect(orders(["Aloo Paratha"])).not.toContain("Masala dosa for two");
});

test("there are always three tickets, at every hour, even when nothing fits", () => {
  for (let hour = 0; hour < 24; hour++) expect(pickIdeas(mealAt(hour), [])).toHaveLength(3);
});

test("cravings are only dishes this user can order", () => {
  expect(pickCravings(["Paneer Biryani", "Veg Hakka Noodles"])).toEqual(["Biryani", "Paneer", "Noodles"]);
  expect(pickCravings([])).toEqual([]);
});
