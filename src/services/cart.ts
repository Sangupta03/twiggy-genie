// The only code that changes carts. Every change deletes the confirmation id,
// so a user can never confirm one cart and be charged for another.

import { and, eq } from "drizzle-orm";
import { checkCart, decide } from "../core/cart-rules";
import { CITY_CENTRES } from "../core/cities";
import { etaMinutes } from "../core/eta";
import { db, type Reader, type Transaction } from "../db/client";
import { cartItems, carts, confirmations, dishes, restaurants, type profiles } from "../db/schema";
import { ServiceError } from "./errors";
import { requireProfile } from "./profile";

export const MAX_QUANTITY = 100; // of one dish

export type SavedProfile = typeof profiles.$inferSelect;

export async function viewCart(userId: string) {
  return loadCart(db, await requireProfile(userId));
}

// Adds to what is already there: two, then one more, makes three.
export async function addToCart(userId: string, dishId: string, quantity: number) {
  const profile = await requireProfile(userId);

  return db.transaction(async (tx) => {
    const { dish, restaurant } = await findDish(tx, dishId);

    await tx.insert(carts).values({ userId, restaurantId: restaurant.id }).onConflictDoNothing();
    const cart = await lockCart(tx, userId);
    if (cart?.restaurantId !== restaurant.id) {
      throw new ServiceError(
        "DIFFERENT_RESTAURANT",
        "The cart already has dishes from another restaurant. Clear it first",
      );
    }

    const [existing] = await tx.select().from(cartItems).where(itemIs(userId, dishId));
    await saveItem(tx, profile, dish, restaurant, (existing?.quantity ?? 0) + quantity, quantity);
    return loadCart(tx, profile);
  });
}

// Sets the exact quantity: "make it two". Zero removes the dish.
export async function setQuantity(userId: string, dishId: string, quantity: number) {
  const profile = await requireProfile(userId);

  return db.transaction(async (tx) => {
    await lockCart(tx, userId);
    const [existing] = await tx.select().from(cartItems).where(itemIs(userId, dishId));
    if (!existing) throw new ServiceError("DISH_NOT_FOUND", "That dish is not in the cart");

    if (quantity === 0) {
      // Always allowed, so a dish that has become unsafe can be taken out.
      await tx.delete(cartItems).where(itemIs(userId, dishId));
      await tx.delete(confirmations).where(eq(confirmations.userId, userId));
      const [left] = await tx.select().from(cartItems).where(eq(cartItems.userId, userId)).limit(1);
      if (!left) await tx.delete(carts).where(eq(carts.userId, userId));
    } else {
      const { dish, restaurant } = await findDish(tx, dishId);
      await saveItem(tx, profile, dish, restaurant, quantity, quantity);
    }
    return loadCart(tx, profile);
  });
}

export async function clearCart(userId: string) {
  await db.transaction(async (tx) => {
    await lockCart(tx, userId);
    await emptyCart(tx, userId);
  });
}

// Deleting the cart also deletes its items.
export async function emptyCart(tx: Transaction, userId: string) {
  await tx.delete(confirmations).where(eq(confirmations.userId, userId));
  await tx.delete(carts).where(eq(carts.userId, userId));
}

// Makes other requests for this cart wait until we finish.
export async function lockCart(tx: Transaction, userId: string) {
  const [cart] = await tx.select().from(carts).where(eq(carts.userId, userId)).for("update");
  return cart;
}

// The cart with fresh prices, ETA and safety checks. Null when it is empty.
export async function loadCart(reader: Reader, profile: SavedProfile) {
  const rows = await reader
    .select({ quantity: cartItems.quantity, dish: dishes, restaurant: restaurants })
    .from(cartItems)
    .innerJoin(dishes, eq(cartItems.dishId, dishes.id))
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(eq(cartItems.userId, profile.userId))
    .orderBy(dishes.id);
  if (rows.length === 0) return null;

  const { restaurant } = rows[0];
  const result = checkCart(rows, profile, whereItIs(restaurant, profile));
  const prepTimes = rows.map((row) => row.dish.prepMinutes);
  const inUserCity = restaurant.city === profile.city;

  return {
    restaurant: { id: restaurant.id, name: restaurant.name },
    items: rows.map(({ dish, quantity }, i) => ({
      dishId: dish.id,
      name: dish.name,
      price: dish.price,
      quantity,
      checks: result.lines[i],
    })),
    total: result.total,
    prepMinutes: Math.max(...prepTimes),
    etaMinutes: inUserCity ? etaMinutes(prepTimes, restaurant, CITY_CENTRES[profile.city]) : null,
    address: profile.address,
    city: profile.city,
    orderChecks: result.order,
    status: decide(result, false),
  };
}

export type Cart = NonNullable<Awaited<ReturnType<typeof loadCart>>>;

type DishRow = typeof dishes.$inferSelect;
type RestaurantRow = typeof restaurants.$inferSelect;

const itemIs = (userId: string, dishId: string) =>
  and(eq(cartItems.userId, userId), eq(cartItems.dishId, dishId));

const whereItIs = (restaurant: RestaurantRow, profile: SavedProfile) => ({
  isOpen: restaurant.isOpen,
  inUserCity: restaurant.city === profile.city,
});

async function findDish(tx: Transaction, dishId: string) {
  const [row] = await tx
    .select({ dish: dishes, restaurant: restaurants })
    .from(dishes)
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(eq(dishes.id, dishId));
  if (!row) throw new ServiceError("DISH_NOT_FOUND", "No dish has that id");
  return row;
}

// Checks the dish, then saves its new quantity.
async function saveItem(
  tx: Transaction,
  profile: SavedProfile,
  dish: DishRow,
  restaurant: RestaurantRow,
  quantity: number,
  asked: number, // what the user typed, which must itself be valid
) {
  if (!Number.isInteger(asked) || asked < 1 || quantity > MAX_QUANTITY) {
    throw new ServiceError("INVALID_QUANTITY", `Choose a whole number from 1 to ${MAX_QUANTITY}`);
  }

  const result = checkCart([{ dish, quantity }], profile, whereItIs(restaurant, profile));
  if (decide(result, true) === "blocked") {
    const failed = [...result.lines.flat(), ...result.order].filter((c) => c.status === "block");
    throw new ServiceError("BLOCKED", "This dish cannot be added", failed);
  }

  await tx
    .insert(cartItems)
    .values({ userId: profile.userId, dishId: dish.id, quantity })
    .onConflictDoUpdate({ target: [cartItems.userId, cartItems.dishId], set: { quantity } });
  await tx.delete(confirmations).where(eq(confirmations.userId, profile.userId));
}
