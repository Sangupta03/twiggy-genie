// Safe Table: a group order. The only code that changes tables, guests and
// their dishes. Safety is checked again on every read and never saved.

import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { decide } from "../core/cart-rules";
import { CITY_CENTRES } from "../core/cities";
import { etaMinutes } from "../core/eta";
import { checkTable, warnNeighbours, whoCanEat, type Guest, type TableLine } from "../core/table-rules";
import { db, type Reader, type Transaction } from "../db/client";
import { dishes, profiles, restaurants, safeTables, tableGuests, tableItems, user } from "../db/schema";
import { MAX_QUANTITY } from "./cart";
import { ServiceError } from "./errors";
import { hashSecret } from "./mcp-token";
import { requireProfile } from "./profile";

const MAX_GUESTS = 12;

const newSecret = () => randomBytes(18).toString("base64url"); // nobody can guess this

// The host is the first guest, with the diet from their own profile.
export async function createTable(userId: string, restaurantId: string): Promise<string> {
  const profile = await requireProfile(userId);
  const [host] = await db.select({ name: user.name }).from(user).where(eq(user.id, userId));
  const [restaurant] = await db.select().from(restaurants).where(eq(restaurants.id, restaurantId));
  if (!restaurant) throw new ServiceError("RESTAURANT_NOT_FOUND", "No restaurant has that id");

  const tableId = newSecret();
  await db.transaction(async (tx) => {
    await tx.insert(safeTables).values({ id: tableId, hostId: userId, restaurantId });
    await tx.insert(tableGuests).values({
      id: randomUUID(), tableId, userId, name: host.name, diet: profile.diet, allergens: profile.allergens,
    });
  });
  return tableId;
}

// Returns the secret for the friend's browser. We keep only its hash.
export async function joinTable(tableId: string, guest: Omit<Guest, "id">): Promise<string> {
  const secret = newSecret();
  await db.transaction(async (tx) => {
    await lockOpenTable(tx, tableId);
    const guests = await tx.select().from(tableGuests).where(eq(tableGuests.tableId, tableId));
    if (guests.length >= MAX_GUESTS) throw new ServiceError("TABLE_FULL", `A table has room for ${MAX_GUESTS}`);

    const { name, diet, allergens } = guest;
    await tx.insert(tableGuests).values({
      id: randomUUID(), tableId, name, diet, allergens, secretHash: hashSecret(secret),
    });
  });
  return secret;
}

// Who is looking? The host is known by their login, a friend by their secret.
export async function findGuestId(tableId: string, userId: string | null, secret: string | null) {
  const guests = await db.select().from(tableGuests).where(eq(tableGuests.tableId, tableId));
  const mine = guests.find(
    (guest) =>
      (userId !== null && guest.userId === userId) ||
      (secret !== null && guest.secretHash === hashSecret(secret)),
  );
  return mine?.id ?? null;
}

export async function addTableItem(
  tableId: string,
  guestId: string,
  item: { dishId: string; shared: boolean; quantity: number },
) {
  if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) {
    throw new ServiceError("INVALID_QUANTITY", `Choose a whole number from 1 to ${MAX_QUANTITY}`);
  }

  await db.transaction(async (tx) => {
    const table = await lockOpenTable(tx, tableId);
    const guests = await tx.select().from(tableGuests).where(eq(tableGuests.tableId, tableId));
    const [dish] = await tx
      .select()
      .from(dishes)
      .where(and(eq(dishes.id, item.dishId), eq(dishes.restaurantId, table.restaurantId)));
    if (!dish) throw new ServiceError("DISH_NOT_FOUND", "This restaurant has no such dish");

    const line = { dish, quantity: item.quantity, guestId: item.shared ? null : guestId };
    const result = checkTable([line], guests, null, await whereItIs(tx, table));
    if (decide(result, true) === "blocked") {
      const failed = [...result.lines.flat(), ...result.order].filter((c) => c.status === "block");
      throw new ServiceError("BLOCKED", "This dish cannot be added", failed);
    }
    await tx.insert(tableItems).values({ id: randomUUID(), tableId, addedBy: guestId, ...item });
  });
}

// You may remove what you added. The host may remove anything.
export async function removeTableItem(tableId: string, guestId: string, itemId: string) {
  await db.transaction(async (tx) => {
    const table = await lockOpenTable(tx, tableId);
    const [me] = await tx.select().from(tableGuests).where(eq(tableGuests.id, guestId));
    const thisItem = and(eq(tableItems.id, itemId), eq(tableItems.tableId, tableId));
    const [item] = await tx.select().from(tableItems).where(thisItem);
    if (!item) return; // already gone

    if (item.addedBy !== guestId && me?.userId !== table.hostId) {
      throw new ServiceError("NOT_ALLOWED", "Only the host or the person who added it can remove this");
    }
    await tx.delete(tableItems).where(thisItem);
  });
}

// Everything the page shows, with fresh safety checks.
export async function viewTable(reader: Reader, tableId: string) {
  const [table] = await reader.select().from(safeTables).where(eq(safeTables.id, tableId));
  if (!table) throw new ServiceError("TABLE_NOT_FOUND", "This table does not exist");

  const [restaurant] = await reader.select().from(restaurants).where(eq(restaurants.id, table.restaurantId));
  const guests = await reader
    .select()
    .from(tableGuests)
    .where(eq(tableGuests.tableId, tableId))
    .orderBy(tableGuests.joinedAt);
  const items = await reader
    .select({ item: tableItems, dish: dishes })
    .from(tableItems)
    .innerJoin(dishes, eq(tableItems.dishId, dishes.id))
    .where(eq(tableItems.tableId, tableId))
    .orderBy(tableItems.id);
  const menu = await reader.select().from(dishes).where(eq(dishes.restaurantId, restaurant.id)).orderBy(dishes.id);
  const [profile] = await reader.select().from(profiles).where(eq(profiles.userId, table.hostId));

  const lines: TableLine[] = items.map(({ item, dish }) => ({
    dish, quantity: item.quantity, guestId: item.shared ? null : item.addedBy,
  }));
  const result = checkTable(lines, guests, profile.budget, {
    isOpen: restaurant.isOpen,
    inUserCity: restaurant.city === profile.city,
  });

  const prepTimes = items.map(({ dish }) => dish.prepMinutes);
  const deliverable = items.length > 0 && restaurant.city === profile.city;

  return {
    id: tableId,
    prepMinutes: Math.max(0, ...prepTimes),
    etaMinutes: deliverable ? etaMinutes(prepTimes, restaurant, CITY_CENTRES[profile.city]) : null,
    restaurant: { id: restaurant.id, name: restaurant.name },
    orderId: table.orderId,
    closed: table.orderedAt !== null,
    guests: guests.map(({ id, name, diet, allergens, userId }) => ({
      id, name, diet, allergens, isHost: userId === table.hostId,
    })),
    items: items.map(({ item, dish }, i) => ({
      id: item.id,
      dishId: dish.id,
      name: dish.name,
      price: dish.price,
      quantity: item.quantity,
      shared: item.shared,
      addedBy: item.addedBy,
      checks: result.lines[i],
      warnings: warnNeighbours(dish, lines[i].guestId, guests),
    })),
    menu: menu.map((dish) => ({
      id: dish.id,
      name: dish.name,
      price: dish.price,
      spiceLevel: dish.spiceLevel,
      rating: dish.rating,
      canEat: whoCanEat(dish, guests),
    })),
    total: result.total,
    orderChecks: result.order,
    status: decide(result, false),
  };
}

export type SafeTable = Awaited<ReturnType<typeof viewTable>>;

// Makes other changes to this table wait. Refuses once it has been ordered.
export async function lockOpenTable(tx: Transaction, tableId: string) {
  const [table] = await tx.select().from(safeTables).where(eq(safeTables.id, tableId)).for("update");
  if (!table) throw new ServiceError("TABLE_NOT_FOUND", "This table does not exist");
  if (table.orderedAt) throw new ServiceError("TABLE_CLOSED", "This table has already ordered");
  return table;
}

async function whereItIs(tx: Transaction, table: typeof safeTables.$inferSelect) {
  const [restaurant] = await tx.select().from(restaurants).where(eq(restaurants.id, table.restaurantId));
  const [host] = await tx.select().from(profiles).where(eq(profiles.userId, table.hostId));
  return { isOpen: restaurant.isOpen, inUserCity: restaurant.city === host.city };
}

// The host's open tables, to find a link again.
export async function listOpenTables(userId: string) {
  return db
    .select({ id: safeTables.id, restaurantName: restaurants.name, createdAt: safeTables.createdAt })
    .from(safeTables)
    .innerJoin(restaurants, eq(safeTables.restaurantId, restaurants.id))
    .where(and(eq(safeTables.hostId, userId), isNull(safeTables.orderedAt)));
}
