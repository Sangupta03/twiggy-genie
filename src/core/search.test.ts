import { expect, test } from "vitest";
import { isAboutFood, matchesSearch, type SearchFilters } from "./search";

const dish = {
  name: "Paneer Biryani (Large)",
  restaurantName: "Royal Corner 4",
  cuisine: "North Indian",
  vegType: "veg" as const,
  price: 300,
  etaMinutes: 30,
  spiceLevel: 3,
  rating: 4.2,
};

test.each<[SearchFilters, boolean]>([
  [{}, true],
  [{ text: "paneer biryanis" }, true],
  [{ text: "ROYAL" }, true],
  [{ text: "north indian" }, true],
  [{ text: "paneer dosa" }, false],
  [{ cuisine: "north indian" }, true],
  [{ cuisine: "Chinese" }, false],
  [{ vegOnly: true }, true],
  [{ maxPrice: 300 }, true],
  [{ maxPrice: 299 }, false],
  [{ maxEtaMinutes: 30 }, true],
  [{ maxEtaMinutes: 29 }, false],
  [{ minSpice: 4 }, false],
  [{ maxSpice: 2 }, false],
  [{ minRating: 4.5 }, false],
])("filters %j: match is %s", (filters, expected) => {
  expect(matchesSearch(dish, filters)).toBe(expected);
});

test("'dosa' finds dosas, not everything sold at Dosa Cafe", () => {
  const paniPuri = { ...dish, name: "Pani Puri", restaurantName: "Dosa Cafe 21", cuisine: "Street Food" };
  expect(matchesSearch(paniPuri, { text: "dosa", isFood: true })).toBe(false);
  expect(matchesSearch(paniPuri, { text: "dosa cafe", isFood: false })).toBe(true);
});

test.each([["dosa", true], ["paneer biryanis", true], ["dosa cafe", false], ["royal corner", false], ["", false]])(
  "is %j about food? %s",
  (text, expected) => {
    expect(isAboutFood(text, ["Masala Dosa", "Paneer Biryani", "Street Food"])).toBe(expected);
  },
);

test.each(["egg", "nonveg", null] as const)("vegOnly leaves out %s dishes", (vegType) => {
  expect(matchesSearch({ ...dish, vegType }, { vegOnly: true })).toBe(false);
  expect(matchesSearch({ ...dish, vegType }, {})).toBe(true);
});
