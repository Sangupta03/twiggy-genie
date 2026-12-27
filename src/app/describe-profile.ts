// The rules every dish is checked against, as short labels: "Veg", "No peanuts".

import { ALLERGEN_LABELS, type Allergen } from "@/core/allergens";
import type { Diet } from "@/core/types";

const DIETS: Record<Diet, string> = {
  veg: "Veg",
  eggetarian: "Eggetarian",
  jain: "Jain",
  nonveg: "Non-veg",
};

export type Rule = { kind: "diet" | "allergen" | "budget" | "city"; label: string };

type Profile = { diet: Diet; allergens: string[]; city: string; budget: number | null };

export function describeProfile(profile: Profile): Rule[] {
  const rules: Rule[] = [{ kind: "diet", label: DIETS[profile.diet] }];
  for (const name of profile.allergens) {
    rules.push({ kind: "allergen", label: `No ${ALLERGEN_LABELS[name as Allergen] ?? name}` });
  }
  if (profile.budget !== null) rules.push({ kind: "budget", label: `Up to ₹${profile.budget}` });
  rules.push({ kind: "city", label: profile.city });
  return rules;
}
