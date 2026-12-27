// Reads a user's past orders and works out their taste. Nothing is stored:
// the orders are the memory, so it can never be out of date.

import { and, desc, eq, isNull } from "drizzle-orm";
import { findTaste } from "../core/taste";
import { db } from "../db/client";
import { dishes, orderItems, orders, restaurants } from "../db/schema";

const MAX_ITEMS = 100; // recent orders say more than old ones

export async function getTaste(userId: string) {
  const items = await db
    .select({
      orderId: orders.id,
      dishName: orderItems.name,
      restaurantName: restaurants.name,
      cuisine: restaurants.cuisine,
      spiceLevel: dishes.spiceLevel,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .innerJoin(dishes, eq(orderItems.dishId, dishes.id))
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    // A cancelled order does not show what someone likes.
    .where(and(eq(orders.userId, userId), isNull(orders.cancelledAt)))
    .orderBy(desc(orders.placedAt))
    .limit(MAX_ITEMS);
  return findTaste(items);
}
