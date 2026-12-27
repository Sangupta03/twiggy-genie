import { expect, test } from "vitest";
import { findTaste, type PastItem } from "./taste";

const item = (orderId: string, dishName: string, spiceLevel = 2, cuisine = "South Indian"): PastItem => ({
  orderId, dishName, spiceLevel, cuisine, restaurantName: "Dosa Cafe 21",
});

test("knows nothing about a new user", () => {
  expect(findTaste([])).toEqual({ usualDishes: [], usualRestaurant: null, usualCuisine: null, usualSpice: null });
});

test("one order is not a habit", () => {
  const taste = findTaste([item("1", "Masala Dosa"), item("1", "Masala Dosa (Large)")]);
  expect(taste).toEqual({ usualDishes: [], usualRestaurant: null, usualCuisine: null, usualSpice: null });
});

test("two orders are, whatever the size", () => {
  const taste = findTaste([item("1", "Masala Dosa (Large)"), item("2", "Masala Dosa")]);
  expect(taste.usualDishes).toEqual(["Masala Dosa"]);
  expect(taste.usualCuisine).toBe("South Indian");
  expect(taste.usualRestaurant).toBe("Dosa Cafe 21");
});

test("puts the most ordered dish first and keeps three", () => {
  const orders = { Idli: 2, Dosa: 5, Vada: 3, Upma: 2, Pongal: 4 };
  const items = Object.entries(orders).flatMap(([name, count]) =>
    Array.from({ length: count }, (_, i) => item(`${i}`, name)),
  );
  expect(findTaste(items).usualDishes).toEqual(["Dosa", "Pongal", "Vada"]);
});

test.each([[1, "mild"], [2, "medium"], [3, "medium"], [4, "hot"]])("spice %s is %s", (level, word) => {
  expect(findTaste([item("1", "A", level), item("2", "B", level)]).usualSpice).toBe(word);
});
