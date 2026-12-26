import { expect, test } from "vitest";
import { distanceKm, etaMinutes } from "./eta";

const here = { lat: 12.97, lng: 77.59 };
// One degree of latitude is about 111.2 km, so this is about 5 km north.
const fiveKmAway = { lat: 12.97 + 5 / 111.2, lng: 77.59 };

test("measures a known distance", () => {
  expect(distanceKm(here, fiveKmAway)).toBeCloseTo(5, 1);
});

test("is only cooking time when the restaurant is next door", () => {
  expect(etaMinutes([20], here, here)).toBe(20);
});

test("adds travel time to cooking time", () => {
  // 5 km x 1.3 = 6.5 km of road. At 25 km/h that is 15.6 minutes.
  expect(etaMinutes([20], here, fiveKmAway)).toBe(36);
});

test("uses the slowest dish, not the sum", () => {
  expect(etaMinutes([10, 25, 15], here, here)).toBe(25);
});

test("refuses bad input instead of returning NaN", () => {
  expect(() => etaMinutes([], here, here)).toThrow(RangeError);
  expect(() => etaMinutes([20], here, { lat: NaN, lng: 77 })).toThrow(RangeError);
});
