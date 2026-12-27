import { expect, test } from "vitest";
import { loadDishes } from "../data/dataset";
import { decide } from "./cart-rules";
import { checkTable, warnNeighbours, whoCanEat, type Guest, type TableLine } from "./table-rules";

const asha: Guest = { id: "asha", name: "Asha", diet: "veg", allergens: ["peanut"] };
const ravi: Guest = { id: "ravi", name: "Ravi", diet: "jain", allergens: [] };
const meera: Guest = { id: "meera", name: "Meera", diet: "veg", allergens: ["dairy"] };
const kabir: Guest = { id: "kabir", name: "Kabir", diet: "nonveg", allergens: [] };
const everyone = [asha, ravi, meera, kabir];

const dishes = loadDishes();
const dish = (name: string) => dishes.find((d) => d.name === name)!;
const line = (name: string, guestId: string | null, quantity = 1): TableLine => ({ dish: dish(name), guestId, quantity });

const check = (lines: TableLine[], guests = everyone) =>
  checkTable(lines, guests, null, { isOpen: true, inUserCity: true });
const decision = (lines: TableLine[], guests = everyone) => decide(check(lines, guests), true);

test("Kabir may have chicken for himself, even with vegetarians at the table", () => {
  expect(decision([line("Butter Chicken", "kabir")])).toBe("allowed");
});

test("the same chicken cannot be shared, and we say who it is wrong for", () => {
  const result = check([line("Butter Chicken", null)]);
  expect(decide(result, true)).toBe("blocked");
  const blocked = result.lines[0].filter((c) => c.status === "block").map((c) => c.message.split(":")[0]);
  expect([...new Set(blocked)]).toEqual(["Asha", "Ravi", "Meera"]);
});

test("one allergy is enough to block a shared dish", () => {
  expect(decision([line("Lemon Rice", "ravi")])).toBe("allowed"); // lists peanuts, but only Ravi eats it
  expect(decision([line("Lemon Rice", null)])).toBe("blocked"); // Asha would eat it too
});

test("a friend who joins late makes an earlier shared dish unsafe", () => {
  const shared = [line("Fruit Custard", null)];
  expect(decision(shared, [asha, ravi])).toBe("allowed");
  expect(decision(shared, [asha, ravi, meera])).toBe("blocked"); // Meera avoids dairy
});

test("blocks a dish when we do not know who will eat it", () => {
  expect(decision([line("Jeera Rice", "stranger")])).toBe("blocked");
  expect(decision([line("Jeera Rice", null)], [])).toBe("blocked");
});

test("a large group order still needs the second yes", () => {
  const result = check([line("Jeera Rice", null, 30)]);
  expect(decide(result, false)).toBe("needs_reconfirmation");
});

test("the menu shows who can eat each dish", () => {
  expect(whoCanEat(dish("Jeera Rice"), everyone)).toEqual(["asha", "ravi", "meera", "kabir"]);
  expect(whoCanEat(dish("Fruit Custard"), everyone)).toEqual(["asha", "ravi", "kabir"]);
  expect(whoCanEat(dish("Butter Chicken"), everyone)).toEqual(["kabir"]);
});

test("warns friends about an allergen on someone else's plate", () => {
  expect(warnNeighbours(dish("Lemon Rice"), "ravi", everyone)).toEqual([
    "Lists peanuts, which Asha avoids. Keep it apart",
  ]);
  expect(warnNeighbours(dish("Jeera Rice"), "ravi", everyone)).toEqual([]);
});
