// Shows the user exactly what they are about to order, and gives out the
// confirmation id that placing the order needs.

import { randomUUID } from "node:crypto";
import { db, type Transaction } from "../db/client";
import { confirmations } from "../db/schema";
import { loadCart, lockCart, type Cart } from "./cart";
import { ServiceError } from "./errors";
import { requireProfile } from "./profile";

const CONFIRMATION_MINUTES = 5;

export async function previewOrder(userId: string) {
  const profile = await requireProfile(userId);

  return db.transaction(async (tx) => {
    await lockCart(tx, userId);
    const cart = await loadCart(tx, profile);
    if (!cart) throw new ServiceError("CART_EMPTY", "The cart is empty");
    stopIfBlocked(cart);

    return { ...(await giveConfirmation(tx, userId, describeForConfirmation(cart))), cart };
  });
}

// "description" is exactly what the user is agreeing to.
export async function giveConfirmation(tx: Transaction, userId: string, description: string) {
  const confirmation = {
    id: randomUUID(),
    cart: description,
    expiresAt: new Date(Date.now() + CONFIRMATION_MINUTES * 60_000),
    askedAgainAt: null,
  };
  await tx
    .insert(confirmations)
    .values({ userId, ...confirmation })
    .onConflictDoUpdate({ target: confirmations.userId, set: confirmation });
  return { confirmationId: confirmation.id, expiresAt: confirmation.expiresAt };
}

export function stopIfBlocked(cart: Cart) {
  const checks = [...cart.items.flatMap((item) => item.checks), ...cart.orderChecks];
  const failed = checks.filter((check) => check.status === "block");
  if (failed.length > 0) throw new ServiceError("BLOCKED", "This order cannot be placed", failed);
}

// If any of this differs at placement, the user agreed to something else.
export function describeForConfirmation(cart: Cart): string {
  return JSON.stringify({
    restaurant: cart.restaurant.id,
    items: cart.items.map((item) => [item.dishId, item.quantity, item.price]),
    address: cart.address,
    city: cart.city,
  });
}
