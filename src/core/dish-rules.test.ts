import { describe, expect, test } from "vitest";
import { loadDishes } from "../data/dataset";
import { checkDish } from "./dish-rules";
import type { Diet, Profile, RuleDish } from "./types";

const vegDish: RuleDish = { vegType: "veg", jainFriendly: false, allergens: [] };
const vegUser: Profile = { diet: "veg", allergens: [] };

function isAllowed(dish: RuleDish, profile: Profile) {
  return checkDish(dish, profile).every((check) => check.status === "pass");
}

function messages(dish: RuleDish, profile: Profile) {
  return checkDish(dish, profile).map((check) => check.message);
}

describe("diet", () => {
  test.each<[Diet, RuleDish["vegType"], boolean, boolean]>([
    // diet, dish type, Jain-friendly, allowed?
    ["veg", "veg", false, true],
    ["veg", "egg", false, false],
    ["veg", "nonveg", false, false],
    ["eggetarian", "veg", false, true],
    ["eggetarian", "egg", false, true],
    ["eggetarian", "nonveg", false, false],
    ["jain", "veg", true, true],
    ["jain", "veg", false, false],
    ["nonveg", "veg", false, true],
    ["nonveg", "egg", false, true],
    ["nonveg", "nonveg", false, true],
  ])("%s user, %s dish, Jain-friendly %s: allowed is %s", (diet, vegType, jainFriendly, allowed) => {
    expect(isAllowed({ vegType, jainFriendly, allergens: [] }, { diet, allergens: [] })).toBe(allowed);
  });

  test("blocks a dish marked Jain-friendly that contains meat", () => {
    const dish: RuleDish = { vegType: "nonveg", jainFriendly: true, allergens: [] };
    expect(isAllowed(dish, { diet: "jain", allergens: [] })).toBe(false);
  });

  test("blocks a diet we do not recognise", () => {
    expect(isAllowed(vegDish, { diet: "keto" as Diet, allergens: [] })).toBe(false);
  });
});

describe("missing or unclear data", () => {
  test("blocks an unknown veg type, even for a nonveg user", () => {
    expect(isAllowed({ ...vegDish, vegType: null }, { diet: "nonveg", allergens: [] })).toBe(false);
  });

  test("blocks an unknown Jain flag for a Jain user", () => {
    expect(isAllowed({ ...vegDish, jainFriendly: null }, { diet: "jain", allergens: [] })).toBe(false);
  });

  test("blocks missing allergen data, but allows an empty list", () => {
    expect(isAllowed({ ...vegDish, allergens: null }, vegUser)).toBe(false);
    expect(isAllowed({ ...vegDish, allergens: [] }, vegUser)).toBe(true);
  });

  test("blocks a dish listing an allergen we do not recognise", () => {
    expect(isAllowed({ ...vegDish, allergens: ["penuts"] }, vegUser)).toBe(false);
  });
});

describe("allergens", () => {
  test("blocks when the user and the dish use different words", () => {
    const dish = { ...vegDish, allergens: ["Peanuts"] };
    expect(isAllowed(dish, { diet: "veg", allergens: ["groundnut"] })).toBe(false);
  });

  test("blocks an allergen the data never tracks", () => {
    expect(isAllowed(vegDish, { diet: "veg", allergens: ["fish"] })).toBe(false);
  });

  test("says 'no peanuts listed' and never promises safety", () => {
    const text = messages(vegDish, { diet: "veg", allergens: ["peanut"] }).join(" ");
    expect(text).toContain("No peanuts listed");
    expect(text).not.toMatch(/peanut-free|guaranteed|safe/i);
  });
});

// Check every real dish by its name, not only by the labels the rules use.
describe("all 3,000 real dishes", () => {
  const dishes = loadDishes();
  const allowedNames = (profile: Profile) =>
    dishes.filter((dish) => isAllowed(dish, profile)).map((dish) => dish.name);

  test.each<[string, Profile, RegExp]>([
    ["veg", { diet: "veg", allergens: [] }, /chicken|mutton|fish|prawn|crab|rogan josh|egg|brownie/i],
    ["eggetarian", { diet: "eggetarian", allergens: [] }, /chicken|mutton|fish|prawn|crab|rogan josh/i],
    ["peanut allergy", { diet: "nonveg", allergens: ["groundnuts"] }, /peanut|kung pao|dabeli|vada pav|lemon rice/i],
    ["shellfish allergy", { diet: "nonveg", allergens: ["shellfish"] }, /prawn|crab/i],
    ["egg allergy", { diet: "nonveg", allergens: ["eggs"] }, /egg|brownie|kathi roll/i],
    ["dairy allergy", { diet: "veg", allergens: ["milk"] }, /paneer|butter|rasmalai|custard/i],
  ])("%s: nothing unsafe gets through, and something is left to eat", (_name, profile, unsafe) => {
    const names = allowedNames(profile);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => unsafe.test(name))).toEqual([]);
  });

  test("a Jain user is only offered dishes marked Jain-friendly", () => {
    const allowed = dishes.filter((dish) => isAllowed(dish, { diet: "jain", allergens: [] }));
    expect(allowed).toHaveLength(768);
    expect(allowed.every((dish) => dish.jainFriendly)).toBe(true);
  });
});
