import { expect, test } from "vitest";
import { loadRestaurants } from "../data/dataset";
import { CITIES, CITY_CENTRES, type City } from "./cities";
import { distanceKm } from "./eta";

const restaurants = loadRestaurants();

test("lists exactly the cities in the dataset", () => {
  const inDataset = new Set(restaurants.map((r) => r.city));
  expect([...CITIES].sort()).toEqual([...inDataset].sort());
});

test("every restaurant is within 20 km of its city centre", () => {
  // Catches a wrong or swapped coordinate.
  const farAway = restaurants.filter((r) => distanceKm(r, CITY_CENTRES[r.city as City]) > 20);
  expect(farAway).toEqual([]);
});
