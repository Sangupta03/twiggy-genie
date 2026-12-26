// Checks a profile before it is saved. The web form can be skipped,
// so this check on the server is the one that counts.

import { z } from "zod";
import { normaliseAllergen } from "../core/allergens";
import { CITIES } from "../core/cities";

const allergenName = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "An allergen cannot be blank")
  .max(40, "An allergen must be 40 characters or fewer")
  .refine((name) => !["none", "no", "nil", "na", "n/a"].includes(name), {
    message: "Leave allergens empty if you have none",
  });

export const profileSchema = z.object({
  address: z
    .string()
    .trim()
    .min(5, "Enter your delivery address")
    .max(200, "The address must be 200 characters or fewer"),
  city: z.enum(CITIES, "Choose one of our cities"),
  diet: z.enum(["veg", "eggetarian", "jain", "nonveg"], "Choose a diet"),
  // Required, even when empty. "Forgot to send it" must not mean "no allergies".
  allergens: z
    .array(allergenName, "Allergens must be a list")
    .max(20, "List 20 allergens or fewer")
    .transform(toStandardNames),
  budget: z
    .number("The budget must be a number")
    .int("Use whole rupees")
    .positive("The budget must be more than 0")
    .max(100_000, "The budget must be ₹100000 or less")
    .nullable(),
});

export type ProfileInput = z.infer<typeof profileSchema>;

// Saves "groundnuts" as "peanut". Keeps names we do not recognise, because
// the safety rules must see them and block.
function toStandardNames(names: string[]): string[] {
  const standard = names.flatMap((name) => {
    const matches: string[] = normaliseAllergen(name);
    return matches.length > 0 ? matches : [name];
  });
  return [...new Set(standard)];
}
