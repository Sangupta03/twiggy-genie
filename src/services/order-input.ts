// The shapes of requests about food. Used by the web routes.

import { z } from "zod";
import { MAX_QUANTITY } from "./cart";

const spice = z.coerce.number().int().min(0).max(5);

// "coerce" turns text into numbers, because everything in a web address is text.
export const searchSchema = z.object({
  text: z.string().max(100).optional(),
  cuisine: z.string().max(50).optional(),
  vegOnly: z.enum(["true", "false"]).transform((word) => word === "true").optional(),
  maxPrice: z.coerce.number().positive().optional(),
  maxEtaMinutes: z.coerce.number().positive().optional(),
  minSpice: spice.optional(),
  maxSpice: spice.optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
});

export const addSchema = z.object({
  dishId: z.string(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY).default(1),
});

export const setQuantitySchema = z.object({
  dishId: z.string(),
  quantity: z.number().int().min(0).max(MAX_QUANTITY), // 0 removes the dish
});

export const placeSchema = z.object({
  confirmationId: z.string(),
  secondYes: z.boolean().default(false),
});
