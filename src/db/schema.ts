// The shape of our database tables.
// After changing this file, run: npm run db:generate, then npm run db:migrate

import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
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
  city: text("city").notNull(),
  diet: diet("diet").notNull(),
  allergens: text("allergens").array().notNull(), // [] means the user has none
  budget: integer("budget"), // whole rupees per order; null means no budget
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
