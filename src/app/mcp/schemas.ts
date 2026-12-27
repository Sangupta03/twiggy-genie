// The typed inputs and outputs of the 8 tools. AI assistants read the
// descriptions here to learn how to call each tool.

import { z } from "zod";
import { MAX_QUANTITY } from "../../services/cart";

const spice = z.number().int().min(0).max(5);

export const inputs = {
  search: z.object({
    query: z.string().max(100).optional().describe("Words from a dish, cuisine or restaurant name, such as 'paneer biryani'. Leave out diets, allergens, meals and tastes: results already fit the user's diet and allergens. Leave empty to see everything"),
    cuisine: z.string().max(50).optional().describe("One of: Biryani, Chinese, Desserts, Healthy, North Indian, Seafood, South Indian, Street Food"),
    veg_only: z.boolean().optional().describe("Only dishes marked veg. Not needed for veg or jain users, whose results are already limited"),
    max_price: z.number().positive().optional().describe("Highest price of one dish, in rupees"),
    max_eta_minutes: z.number().positive().optional().describe("Longest delivery time, in minutes"),
    min_spice: spice.optional().describe("0 is not spicy, 5 is very spicy"),
    max_spice: spice.optional(),
    min_rating: z.number().min(0).max(5).optional().describe("Lowest dish rating"),
  }),
  menu: z.object({ restaurant_id: z.string().describe("Such as R001") }),
  add: z.object({
    dish_id: z.string().describe("Such as D0001"),
    quantity: z.number().int().min(0).max(MAX_QUANTITY).default(1),
    mode: z
      .enum(["add", "set"])
      .default("add")
      .describe("'add' adds to what is in the cart. 'set' changes a dish that is already in the cart to this exact quantity, and 0 removes it"),
  }),
  none: z.object({}),
  place: z.object({
    confirmation_id: z.string().describe("From preview_order. Works once, for 5 minutes"),
    second_confirmation: z
      .boolean()
      .default(false)
      .describe("Send true only after place_order returned needs_reconfirmation and the user said yes again"),
  }),
  order: z.object({ order_id: z.string().describe("From place_order") }),
};

const check = z.object({
  rule: z.string(),
  status: z.enum(["pass", "confirm", "block"]),
  message: z.string(),
});

const dish = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  spice_level: z.number(),
  rating: z.number(),
  eta_minutes: z.number().nullable(),
  checks: z.array(check),
});

const restaurant = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  cuisine: z.string(),
  rating: z.number(),
  price_band: z.number(),
});

const cart = z.object({
  restaurant: z.object({ id: z.string(), name: z.string() }),
  items: z.array(
    z.object({
      dish_id: z.string(),
      name: z.string(),
      price: z.number(),
      quantity: z.number(),
      checks: z.array(check),
    }),
  ),
  total: z.number(),
  eta_minutes: z.number().nullable(),
  address: z.string(),
  city: z.string(),
  order_checks: z.array(check),
  status: z.enum(["allowed", "needs_reconfirmation", "blocked"]),
});

const orderState = z.enum([
  "PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED",
]);

export const outputs = {
  search: z.object({
    city: z.string(),
    corrected_to: z.string().nullable().describe("The spelling we searched for, when the query had a mistake"),
    checked_dishes: z.number(),
    safe_matches: z.number(),
    blocked: z.array(z.object({ reason: z.string(), count: z.number() })),
    restaurants: z.array(restaurant.extend({ dishes: z.array(dish) })),
  }),
  menu: z.object({
    restaurant: restaurant.extend({
      open_hours: z.string(),
      is_open: z.boolean(),
      in_user_city: z.boolean(),
    }),
    dishes: z.array(dish.extend({ allowed: z.boolean() })),
  }),
  cart: z.object({ cart: cart.nullable().describe("null when the cart is empty") }),
  preview: z.object({ confirmation_id: z.string(), expires_at: z.string(), cart }),
  place: z.object({
    status: z.enum(["placed", "needs_reconfirmation"]),
    total: z.number(),
    order_id: z.string().optional(),
    eta_minutes: z.number().optional(),
    reasons: z.array(z.string()).optional().describe("Why a second yes is needed"),
  }),
  track: z.object({
    order_id: z.string(),
    state: orderState,
    minutes_left: z.number(),
    can_cancel: z.boolean(),
    restaurant_name: z.string(),
    address: z.string(),
    total: z.number(),
    items: z.array(
      z.object({ dish_id: z.string(), name: z.string(), price: z.number(), quantity: z.number() }),
    ),
    receipt: z.object({
      dishes: z.array(z.object({ dish_id: z.string(), name: z.string(), checks: z.array(check) })),
      order: z.array(check),
    }),
  }),
  cancel: z.object({ order_id: z.string(), state: orderState }),
};
