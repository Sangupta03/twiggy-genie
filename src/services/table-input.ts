// Checks what people send about a Safe Table.

import { z } from "zod";
import { MAX_QUANTITY } from "./cart";
import { profileSchema } from "./profile-input";

export const createTableSchema = z.object({ restaurantId: z.string() });

// The same diet and allergen checks as a profile.
export const guestSchema = profileSchema
  .pick({ diet: true, allergens: true })
  .extend({ name: z.string().trim().min(1, "Enter your name").max(30, "Use 30 characters or fewer") });

export const addItemSchema = z.object({
  dishId: z.string(),
  shared: z.boolean(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY).default(1),
});

export const removeItemSchema = z.object({ itemId: z.string() });
