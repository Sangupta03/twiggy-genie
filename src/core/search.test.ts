import { expect, test } from "vitest";
import { matchesSearch, type SearchFilters } from "./search";

const dish = {
  name: "Paneer Biryani (Large)",
  restaurantName: "Royal Corner 4",
  cuisine: "North Indian",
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
