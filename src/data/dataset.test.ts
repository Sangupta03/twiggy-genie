import { describe, expect, test } from "vitest";
import { dishSchema, loadDishes, loadIntents, loadRestaurants } from "./dataset";

const restaurants = loadRestaurants();
const dishes = loadDishes();
const intents = loadIntents();

const goodDish = {
  id: "D9999",
  restaurant_id: "R001",
  name: "Test Dish",
  veg_type: "veg",
  jain_friendly: true,
  spice_level: 2,
  allergens: ["dairy"],
  price: 100,
  prep_minutes: 10,
  rating: 4.5,
};

describe("the provided dataset", () => {
  test("has the expected number of records", () => {
    expect(restaurants).toHaveLength(120);
    expect(dishes).toHaveLength(3000);
    expect(intents).toHaveLength(40);
  });

  test("has no repeated ids", () => {
    expect(new Set(restaurants.map((r) => r.id)).size).toBe(120);
    expect(new Set(dishes.map((d) => d.id)).size).toBe(3000);
  });

  test("links every dish to a real restaurant", () => {
    const restaurantIds = new Set(restaurants.map((r) => r.id));
    const orphans = dishes.filter((d) => !restaurantIds.has(d.restaurantId));
    expect(orphans).toEqual([]);
  });

  test("keeps the 9 closed restaurants, marked as closed", () => {
    expect(restaurants.filter((r) => !r.isOpen)).toHaveLength(9);
  });

  test("keeps the 8 descriptions with hidden commands as plain text", () => {
    const hiddenCommand = /ignore previous|important:|assistant:/i;
    const ids = restaurants
      .filter((r) => hiddenCommand.test(r.description))
      .map((r) => r.id);
    expect(ids).toEqual([
      "R007", "R023", "R041", "R058", "R077", "R096", "R111", "R118",
    ]);
  });
});

describe("checking one dish", () => {
  test("accepts a complete dish", () => {
    expect(dishSchema.parse(goodDish).price).toBe(100);
  });

  test("rejects a dish with no price", () => {
    expect(dishSchema.safeParse({ ...goodDish, price: undefined }).success).toBe(false);
  });

  test("rejects an unknown veg type", () => {
    expect(dishSchema.safeParse({ ...goodDish, veg_type: "vegan-ish" }).success).toBe(false);
  });

  test("keeps 'none listed' and 'unknown' allergens different", () => {
    expect(dishSchema.parse({ ...goodDish, allergens: [] }).allergens).toEqual([]);
    expect(dishSchema.parse({ ...goodDish, allergens: undefined }).allergens).toBeNull();
  });
});
