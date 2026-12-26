import { expect, test } from "vitest";
import { normaliseAllergen } from "./allergens";

test.each([
  ["peanut", ["peanut"]],
  ["PEANUTS", ["peanut"]],
  ["  Groundnuts ", ["peanut"]],
  ["moongphali", ["peanut"]],
  ["tree_nut", ["tree_nut"]],
  ["Tree-Nuts", ["tree_nut"]],
  ["cashews", ["tree_nut"]],
  ["milk", ["dairy"]],
  ["Eggs", ["egg"]],
  ["wheat", ["gluten"]],
  ["soya", ["soy"]],
  ["prawns", ["shellfish"]],
  ["radish", []],
])("reads %j as %j", (name, expected) => {
  expect(normaliseAllergen(name)).toEqual(expected);
});

test("treats plain 'nuts' as both peanuts and tree nuts", () => {
  expect(normaliseAllergen("nuts")).toEqual(["peanut", "tree_nut"]);
});

test.each(["fish", "sesame", "", "constructor"])("does not guess about %j", (name) => {
  expect(normaliseAllergen(name)).toEqual([]);
});
