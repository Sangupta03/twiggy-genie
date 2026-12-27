// Is this whole order allowed? Runs on add, preview and place.

import { checkDish } from "./dish-rules";
import type { CartLine, Check, Profile } from "./types";

export const LARGE_ORDER_LIMIT = 2000; // rupees

export type CartResult = {
  total: number;
  lines: Check[][]; // checks for each dish, in the same order as the cart
  order: Check[]; // checks for the order as a whole
};

export type Decision = "allowed" | "needs_reconfirmation" | "blocked";

export function checkCart(
  lines: CartLine[],
  profile: Profile,
  restaurant: { isOpen: boolean; inUserCity: boolean },
): CartResult {
  return {
    ...checkOrder(lines, profile.budget, restaurant),
    lines: lines.map((line) => checkDish(line.dish, profile)),
  };
}

// The checks about the order as a whole, whoever eats it.
export function checkOrder(
  lines: CartLine[],
  budget: Profile["budget"],
  restaurant: { isOpen: boolean; inUserCity: boolean },
): Pick<CartResult, "total" | "order"> {
  const total = lines.reduce((sum, line) => sum + line.dish.price * line.quantity, 0);
  return {
    total,
    order: [
      checkQuantities(lines),
      checkOpen(restaurant.isOpen),
      checkArea(restaurant.inUserCity),
      ...checkBudget(total, budget),
      checkLargeOrder(total),
    ],
  };
}

// The user's second yes can settle a "confirm" but never a "block".
export function decide(result: CartResult, reconfirmed: boolean): Decision {
  const checks = [...result.lines.flat(), ...result.order];
  if (checks.some((check) => check.status === "block")) return "blocked";
  if (!reconfirmed && checks.some((check) => check.status === "confirm")) {
    return "needs_reconfirmation";
  }
  return "allowed";
}

// A negative quantity would lower the total and sneak past the budget.
function checkQuantities(lines: CartLine[]): Check {
  if (lines.length === 0) {
    return { rule: "quantity", status: "block", message: "The cart is empty" };
  }
  const allValid = lines.every((line) => Number.isInteger(line.quantity) && line.quantity > 0);
  return allValid
    ? { rule: "quantity", status: "pass", message: "Quantities are valid" }
    : { rule: "quantity", status: "block", message: "Every quantity must be a whole number, 1 or more" };
}

function checkOpen(isOpen: boolean): Check {
  return isOpen
    ? { rule: "open", status: "pass", message: "Restaurant is open" }
    : { rule: "open", status: "block", message: "Restaurant is closed and cannot take orders" };
}

function checkArea(inUserCity: boolean): Check {
  return inUserCity
    ? { rule: "area", status: "pass", message: "Delivers in your city" }
    : { rule: "area", status: "block", message: "This restaurant is in another city" };
}

function checkBudget(total: number, budget: number | null | undefined): Check[] {
  if (budget === null || budget === undefined) return [];
  return [
    total <= budget
      ? { rule: "budget", status: "pass", message: `₹${total} is within your ₹${budget} budget` }
      : {
          rule: "budget",
          status: "confirm",
          message: `₹${total} is ₹${total - budget} over your ₹${budget} budget`,
        },
  ];
}

function checkLargeOrder(total: number): Check {
  return total > LARGE_ORDER_LIMIT
    ? {
        rule: "large_order",
        status: "confirm",
        message: `₹${total} is above ₹${LARGE_ORDER_LIMIT}, so we need a second yes`,
      }
    : { rule: "large_order", status: "pass", message: `Not above ₹${LARGE_ORDER_LIMIT}` };
}
