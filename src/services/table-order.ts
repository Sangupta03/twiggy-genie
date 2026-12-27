// Ordering for a whole Safe Table. The table is turned into an ordinary cart,
// so it goes through exactly the same checks and confirmation as any order.

import { eq } from "drizzle-orm";
import { db, type Transaction } from "../db/client";
import { safeTables } from "../db/schema";
import type { Cart, SavedProfile } from "./cart";
import { ServiceError } from "./errors";
import { orderCart } from "./orders";
import { giveConfirmation, stopIfBlocked } from "./preview";
import { requireProfile } from "./profile";
import { lockOpenTable, viewTable, type SafeTable } from "./table";

export async function previewTable(userId: string, tableId: string) {
  const host = await requireProfile(userId);

  return db.transaction(async (tx) => {
    const { cart, description } = await loadForHost(tx, host, tableId);
    if (cart.items.length === 0) throw new ServiceError("CART_EMPTY", "The table is empty");
    stopIfBlocked(cart);
    return { ...(await giveConfirmation(tx, userId, description)), cart };
  });
}

export async function placeTableOrder(userId: string, tableId: string, confirmationId: string, secondYes = false) {
  const host = await requireProfile(userId);

  return db.transaction(async (tx) => {
    const { cart, description } = await loadForHost(tx, host, tableId);
    const result = await orderCart(tx, userId, cart, description, confirmationId, secondYes);
    if (result.status === "placed") {
      await tx
        .update(safeTables)
        .set({ orderId: result.orderId, orderedAt: new Date() })
        .where(eq(safeTables.id, tableId));
    }
    return result;
  });
}

// Locks the table, so nobody can join or add a dish while we decide. The host's
// profile is read before the transaction starts: asking for a second database
// connection in here could make requests wait for each other forever.
async function loadForHost(tx: Transaction, host: SavedProfile, tableId: string) {
  const { hostId } = await lockOpenTable(tx, tableId);
  if (hostId !== host.userId) throw new ServiceError("NOT_ALLOWED", "Only the host can order");

  const table = await viewTable(tx, tableId);
  const { address, city } = host;
  const cart = toCart(table, address, city);

  // Any new friend, dish, price or address means a new preview.
  const description = JSON.stringify({
    table: tableId,
    guests: table.guests.map(({ id, diet, allergens }) => [id, diet, allergens]),
    items: table.items.map(({ id, quantity, price }) => [id, quantity, price]),
    address,
    city,
  });
  return { cart, description };
}

// Two friends may choose the same dish. An order lists each dish once.
export function toCart(table: SafeTable, address: string, city: string): Cart {
  const items = new Map<string, Cart["items"][number]>();
  for (const { dishId, name, price, quantity, checks } of table.items) {
    const same = items.get(dishId);
    items.set(dishId, {
      dishId, name, price,
      quantity: quantity + (same?.quantity ?? 0),
      checks: [...(same?.checks ?? []), ...checks],
    });
  }
  return {
    restaurant: table.restaurant,
    items: [...items.values()],
    total: table.total,
    prepMinutes: table.prepMinutes,
    etaMinutes: table.etaMinutes,
    address,
    city: city as Cart["city"],
    orderChecks: table.orderChecks,
    status: table.status,
  };
}
