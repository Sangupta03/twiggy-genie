// The shape of our database tables.
// After changing this file, run: npm run db:generate, then npm run db:migrate

import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { City } from "../core/cities";
import type { Receipt } from "../core/types";
import { user } from "./auth-schema";

export * from "./auth-schema";

export const vegType = pgEnum("veg_type", ["veg", "egg", "nonveg"]);

export const restaurants = pgTable("restaurants", {
  id: text("id").primaryKey(), // R001 to R120, as given in the dataset
  name: text("name").notNull(),
  city: text("city").notNull(),
  cuisine: text("cuisine").notNull(),
  // UNTRUSTED: some descriptions contain hidden commands. Never send to the AI.
  description: text("description").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  rating: doublePrecision("rating").notNull(),
  openHours: text("open_hours").notNull(),
  isOpen: boolean("is_open").notNull(),
  priceBand: integer("price_band").notNull(),
});

export const dishes = pgTable(
  "dishes",
  {
    id: text("id").primaryKey(), // D0001 to D3000, as given in the dataset
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    name: text("name").notNull(),
    // These three may be null. Null means "unknown", so the dish is blocked.
    vegType: vegType("veg_type"),
    jainFriendly: boolean("jain_friendly"),
    allergens: text("allergens").array(),
    spiceLevel: integer("spice_level").notNull(), // 0 to 5
    price: integer("price").notNull(), // whole rupees
    prepMinutes: integer("prep_minutes").notNull(),
    rating: doublePrecision("rating").notNull(),
  },
  // Makes "show me this restaurant's menu" fast.
  (table) => [index("dishes_restaurant_id_idx").on(table.restaurantId)],
);

export const diet = pgEnum("diet", ["veg", "eggetarian", "jain", "nonveg"]);

export const profiles = pgTable("profiles", {
  // The user id is also the primary key, so each user has one profile at most.
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  address: text("address").notNull(),
  city: text("city").$type<City>().notNull(),
  diet: diet("diet").notNull(),
  allergens: text("allergens").array().notNull(), // [] means the user has none
  budget: integer("budget"), // whole rupees per order; null means no budget
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

const ownerId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

// One cart per user, for one restaurant.
export const carts = pgTable("carts", {
  userId: ownerId().primaryKey(),
  restaurantId: text("restaurant_id")
    .notNull()
    .references(() => restaurants.id),
});

export const cartItems = pgTable(
  "cart_items",
  {
    userId: text("user_id")
      .notNull()
      .references(() => carts.userId, { onDelete: "cascade" }),
    dishId: text("dish_id")
      .notNull()
      .references(() => dishes.id),
    quantity: integer("quantity").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.dishId] })],
);

// A row exists only while its id can still be used. Placing the order or
// changing the cart deletes it.
export const confirmations = pgTable("confirmations", {
  id: text("id").primaryKey(), // random
  userId: ownerId().unique(), // one at a time, so a new preview replaces the old one
  cart: text("cart").notNull(), // exactly what the user was shown
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  // Set once we have asked for the second yes. A yes before that does not count.
  askedAgainAt: timestamp("asked_again_at", { withTimezone: true }),
});

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    userId: ownerId(),
    restaurantId: text("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    address: text("address").notNull(),
    city: text("city").notNull(),
    total: integer("total").notNull(),
    prepMinutes: integer("prep_minutes").notNull(),
    etaMinutes: integer("eta_minutes").notNull(),
    receipt: jsonb("receipt").$type<Receipt>().notNull(),
    placedAt: timestamp("placed_at", { withTimezone: true }).notNull(),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (table) => [index("orders_user_id_idx").on(table.userId)],
);

// Name and price are copied, so later menu changes do not rewrite old orders.
export const orderItems = pgTable(
  "order_items",
  {
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    dishId: text("dish_id")
      .notNull()
      .references(() => dishes.id),
    name: text("name").notNull(),
    price: integer("price").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (table) => [primaryKey({ columns: [table.orderId, table.dishId] })],
);

// Lets an AI assistant act for a user. One token each: a new one replaces it.
export const mcpTokens = pgTable("mcp_tokens", {
  userId: ownerId().primaryKey(),
  tokenHash: text("token_hash").notNull().unique(), // never the token itself
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
