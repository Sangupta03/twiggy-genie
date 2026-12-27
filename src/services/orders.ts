// The only code that creates or cancels orders.

import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { canCancel, orderState } from "../core/order-state";
import { db, type Transaction } from "../db/client";
import { confirmations, orderItems, orders, restaurants } from "../db/schema";
import { emptyCart, loadCart, lockCart, type Cart } from "./cart";
import { ServiceError } from "./errors";
import { describeForConfirmation, stopIfBlocked } from "./preview";
import { requireProfile } from "./profile";

// Everything here happens in one transaction: either the confirmation id is
// used up and the order exists, or nothing changed.
export async function placeOrder(userId: string, confirmationId: string, secondYes = false) {
  const profile = await requireProfile(userId);

  return db.transaction(async (tx) => {
    // If two requests arrive together, the second waits here and then finds
    // that the id is gone.
    await lockCart(tx, userId);
    const cart = await loadCart(tx, profile);
    const description = cart && describeForConfirmation(cart);

    const result = await orderCart(tx, userId, cart, description, confirmationId, secondYes);
    if (result.status === "placed") await emptyCart(tx, userId);
    return result;
  });
}

// The one way to create an order, for a cart and for a Safe Table. The caller
// must hold the lock and must have just loaded the cart.
export async function orderCart(
  tx: Transaction,
  userId: string,
  cart: Cart | null,
  description: string | null, // what the user would be agreeing to now
  confirmationId: string,
  secondYes: boolean,
) {
  const idIs = and(eq(confirmations.id, confirmationId), eq(confirmations.userId, userId));
  const [confirmation] = await tx.select().from(confirmations).where(idIs);
  if (!confirmation || !cart || confirmation.cart !== description) {
    throw new ServiceError(
      "CONFIRMATION_INVALID",
      "This confirmation was already used, or the order has changed. Preview it again",
    );
  }
  if (confirmation.expiresAt <= new Date()) {
    throw new ServiceError("CONFIRMATION_EXPIRED", "This confirmation expired. Preview the order again");
  }

  // The restaurant may have closed, or a profile changed, since the preview.
  stopIfBlocked(cart);

  // A yes only counts after we have asked, so an AI cannot send it early.
  if (cart.status === "needs_reconfirmation" && !(secondYes && confirmation.askedAgainAt)) {
    await tx.update(confirmations).set({ askedAgainAt: new Date() }).where(idIs);
    return {
      status: "needs_reconfirmation" as const,
      total: cart.total,
      reasons: cart.orderChecks.filter((check) => check.status === "confirm").map((c) => c.message),
    };
  }

  const { etaMinutes } = cart;
  if (etaMinutes === null) throw new Error("An allowed order must have an ETA");

  const order = {
    id: randomUUID(),
    userId,
    restaurantId: cart.restaurant.id,
    address: cart.address,
    city: cart.city,
    total: cart.total,
    prepMinutes: cart.prepMinutes,
    etaMinutes,
    receipt: {
      dishes: cart.items.map(({ dishId, name, checks }) => ({ dishId, name, checks })),
      order: cart.orderChecks,
    },
    placedAt: new Date(),
  };
  await tx.insert(orders).values(order);
  await tx.insert(orderItems).values(
    cart.items.map(({ dishId, name, price, quantity }) => ({ orderId: order.id, dishId, name, price, quantity })),
  );
  await tx.delete(confirmations).where(idIs); // it works only once

  return { status: "placed" as const, orderId: order.id, total: order.total, etaMinutes };
}

export async function trackOrder(userId: string, orderId: string) {
  const [row] = await db
    .select({ order: orders, restaurantName: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(orderIs(userId, orderId));
  if (!row) throw orderNotFound();

  const items = await db
    .select({ dishId: orderItems.dishId, name: orderItems.name, price: orderItems.price, quantity: orderItems.quantity })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  const state = stateNow(row.order);
  const active = state !== "DELIVERED" && state !== "CANCELLED";
  return {
    orderId,
    state,
    minutesLeft: active ? Math.ceil(row.order.etaMinutes - minutesSince(row.order.placedAt)) : 0,
    canCancel: canCancel(state),
    restaurantName: row.restaurantName,
    address: row.order.address,
    total: row.order.total,
    items,
    receipt: row.order.receipt,
  };
}

// Newest first.
export async function listOrders(userId: string) {
  const rows = await db
    .select({ order: orders, restaurantName: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.placedAt))
    .limit(20);
  return rows.map(({ order, restaurantName }) => ({
    orderId: order.id,
    restaurantName,
    total: order.total,
    state: stateNow(order),
    placedAt: order.placedAt,
  }));
}

export async function cancelOrder(userId: string, orderId: string) {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(orderIs(userId, orderId)).for("update");
    if (!order) throw orderNotFound();

    const state = stateNow(order);
    if (!canCancel(state)) {
      throw new ServiceError("CANNOT_CANCEL", `The order is ${state}, so it can no longer be cancelled`);
    }
    await tx.update(orders).set({ cancelledAt: new Date() }).where(orderIs(userId, orderId));
    return { orderId, state: "CANCELLED" as const };
  });
}

// Another user's order looks exactly like one that does not exist.
const orderIs = (userId: string, orderId: string) =>
  and(eq(orders.id, orderId), eq(orders.userId, userId));

const orderNotFound = () => new ServiceError("ORDER_NOT_FOUND", "You have no order with that id");

// For demos: SIMULATOR_SPEED=10 makes one real minute count as ten.
function minutesSince(date: Date): number {
  const speed = Number(process.env.SIMULATOR_SPEED) || 1;
  return ((Date.now() - date.getTime()) / 60_000) * speed;
}

function stateNow(order: typeof orders.$inferSelect) {
  return orderState({
    minutesSincePlaced: minutesSince(order.placedAt),
    prepMinutes: order.prepMinutes,
    etaMinutes: order.etaMinutes,
    cancelled: order.cancelledAt !== null,
  });
}
