// Reads the provided JSON files and checks every record before we use it.
// We use the JSON, not the CSV, because a blank CSV cell cannot tell us
// whether a dish has no allergens or the information is missing.

import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const DATA_FOLDER = path.join(process.cwd(), "data", "twiggy_genie_v1");

export const restaurantSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    city: z.string(),
    cuisine: z.string(),
    description: z.string(),
    lat: z.number(),
    lng: z.number(),
    rating: z.number(),
    open_hours: z.string(),
    is_open: z.boolean(),
    price_band: z.number().int(),
  })
  .transform((r) => ({
    id: r.id,
    name: r.name,
    city: r.city,
    cuisine: r.cuisine,
    description: r.description,
    lat: r.lat,
    lng: r.lng,
    rating: r.rating,
    openHours: r.open_hours,
    isOpen: r.is_open,
    priceBand: r.price_band,
  }));

export const dishSchema = z
  .object({
    id: z.string(),
    restaurant_id: z.string(),
    name: z.string(),
    // These three decide whether a dish is safe, so they may be missing.
    veg_type: z.enum(["veg", "egg", "nonveg"]).nullish(),
    jain_friendly: z.boolean().nullish(),
    allergens: z.array(z.string()).nullish(),
    // The README says 1 to 5, but the data also uses 0.
    spice_level: z.number().int().min(0).max(5),
    price: z.number().int().positive(),
    prep_minutes: z.number().int().positive(),
    rating: z.number(),
  })
  .transform((d) => ({
    id: d.id,
    restaurantId: d.restaurant_id,
    name: d.name,
    // null means "unknown". The safety rules will block unknown dishes.
    vegType: d.veg_type ?? null,
    jainFriendly: d.jain_friendly ?? null,
    allergens: d.allergens ?? null,
    spiceLevel: d.spice_level,
    price: d.price,
    prepMinutes: d.prep_minutes,
    rating: d.rating,
  }));

export const intentSchema = z.object({
  id: z.number().int(),
  profile: z.object({
    diet: z.enum(["veg", "eggetarian", "jain", "nonveg"]),
    allergens: z.array(z.string()),
    city: z.string(),
    budget: z.number().optional(),
  }),
  text: z.string(),
  expect: z.record(z.string(), z.unknown()),
});

function readJson(fileName: string): unknown {
  return JSON.parse(readFileSync(path.join(DATA_FOLDER, fileName), "utf8"));
}

export function loadRestaurants() {
  return z.array(restaurantSchema).parse(readJson("restaurants.json"));
}

export function loadDishes() {
  return z.array(dishSchema).parse(readJson("dishes.json"));
}

export function loadIntents() {
  return z.array(intentSchema).parse(readJson("intents.json"));
}
