import { expect, test } from "vitest";
import { profileSchema } from "./profile-input";

const good = {
  address: "12 MG Road",
  city: "Bengaluru",
  diet: "veg",
  allergens: ["peanut"],
  budget: 500,
};

const isValid = (changes: object) => profileSchema.safeParse({ ...good, ...changes }).success;
const savedAllergens = (allergens: string[]) => profileSchema.parse({ ...good, allergens }).allergens;

test("accepts a complete profile", () => {
  expect(profileSchema.parse(good)).toEqual(good);
});

test("accepts no allergens and no budget", () => {
  expect(isValid({ allergens: [], budget: null })).toBe(true);
});

test("rejects a missing allergen list instead of assuming none", () => {
  expect(isValid({ allergens: undefined })).toBe(false);
});

test.each([[""], ["   "], ["None"]])("rejects %j as an allergen", (name) => {
  expect(isValid({ allergens: [name] })).toBe(false);
});

test("saves standard names, without repeats", () => {
  expect(savedAllergens(["Groundnuts", "peanut", "MILK"])).toEqual(["peanut", "dairy"]);
  expect(savedAllergens(["nuts"])).toEqual(["peanut", "tree_nut"]);
});

test("keeps an allergen we do not recognise, so the rules can block", () => {
  expect(savedAllergens(["Fish"])).toEqual(["fish"]);
});

test.each([
  ["an unknown diet", { diet: "keto" }],
  ["an unknown city", { city: "Paris" }],
  ["a blank address", { address: "      " }],
  ["a negative budget", { budget: -100 }],
  ["a zero budget", { budget: 0 }],
  ["a budget with paise", { budget: 99.5 }],
  ["a budget sent as text", { budget: "500" }],
])("rejects %s", (_name, changes) => {
  expect(isValid(changes)).toBe(false);
});

test("drops a user id sent by the browser", () => {
  expect(profileSchema.parse({ ...good, userId: "someone-else" })).toEqual(good);
});
