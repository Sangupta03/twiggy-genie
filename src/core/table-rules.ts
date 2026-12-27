// The rules for a group order. A personal dish is checked against the person
// eating it. A shared dish is checked against everyone at the table.

import { ALLERGEN_LABELS, normaliseAllergen } from "./allergens";
import { checkOrder, type CartResult } from "./cart-rules";
import { checkDish } from "./dish-rules";
import type { CartLine, Check, Profile, RuleDish } from "./types";

export type Guest = { id: string; name: string } & Pick<Profile, "diet" | "allergens">;

export type TableLine = CartLine & {
  guestId: string | null; // who it is for, or null when it is shared
};

// The result has the same shape as a normal cart, so decide() works on both.
export function checkTable(
  lines: TableLine[],
  guests: Guest[],
  budget: Profile["budget"],
  restaurant: { isOpen: boolean; inUserCity: boolean },
): CartResult {
  return {
    ...checkOrder(lines, budget, restaurant),
    lines: lines.map((line) => checkTableDish(line.dish, line.guestId, guests)),
  };
}

export function checkTableDish(dish: RuleDish, guestId: string | null, guests: Guest[]): Check[] {
  const eaters = guestId === null ? guests : guests.filter((guest) => guest.id === guestId);

  // With nobody to check against, every check would pass. So block instead.
  if (eaters.length === 0) {
    return [{ rule: "data", status: "block", message: "We do not know who will eat this dish" }];
  }

  return eaters.flatMap((guest) =>
    checkDish(dish, guest).map((check) => ({ ...check, message: `${guest.name}: ${check.message}` })),
  );
}

// For the menu: which guests may eat this dish?
export function whoCanEat(dish: RuleDish, guests: Guest[]): string[] {
  return guests
    .filter((guest) => checkDish(dish, guest).every((check) => check.status !== "block"))
    .map((guest) => guest.id);
}

// Someone else's plate is not blocked, but friends share a table and spoons.
// So we tell them which personal dishes to keep apart.
export function warnNeighbours(dish: RuleDish, guestId: string | null, guests: Guest[]): string[] {
  if (guestId === null) return []; // shared dishes are checked against everyone
  const inDish = new Set((dish.allergens ?? []).flatMap(normaliseAllergen));

  return guests.flatMap((guest) => {
    if (guest.id === guestId) return [];
    const risky = guest.allergens.flatMap(normaliseAllergen).filter((allergen) => inDish.has(allergen));
    return risky.map((allergen) => `Lists ${ALLERGEN_LABELS[allergen]}, which ${guest.name} avoids. Keep it apart`);
  });
}
