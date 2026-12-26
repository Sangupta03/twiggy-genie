// Is this one dish safe for this one person?
// Nothing here is ever "confirm": a yes from the user cannot make a dish safe.

import { ALLERGEN_LABELS, normaliseAllergen } from "./allergens";
import type { Check, Profile, RuleDish } from "./types";

export function checkDish(dish: RuleDish, profile: Profile): Check[] {
  return [checkDiet(dish, profile), ...checkAllergens(dish, profile)];
}

function checkDiet(dish: RuleDish, profile: Profile): Check {
  const pass = (message: string): Check => ({ rule: "diet", status: "pass", message });
  const block = (message: string): Check => ({ rule: "diet", status: "block", message });

  if (dish.vegType === null) {
    return block("We do not know if this dish is veg, egg or non-veg");
  }

  switch (profile.diet) {
    case "nonveg":
      return pass("Fits a non-veg diet");
    case "eggetarian":
      return dish.vegType === "nonveg"
        ? block("Contains meat or fish, so it does not fit an eggetarian diet")
        : pass("Fits an eggetarian diet");
    case "veg":
      return dish.vegType === "veg"
        ? pass("Marked veg")
        : block("Contains meat, fish or egg, so it does not fit a veg diet");
    case "jain":
      if (dish.jainFriendly === null) return block("We do not know if this dish is Jain-friendly");
      if (!dish.jainFriendly) return block("Not marked Jain-friendly");
      // A Jain-friendly dish with meat or egg is a data mistake. Do not trust it.
      if (dish.vegType !== "veg") return block("Marked Jain-friendly but not veg, so the data is unclear");
      return pass("Marked Jain-friendly");
    default:
      // Only reached if bad data gets past the types. When unsure, block.
      return block("We do not recognise this diet");
  }
}

function checkAllergens(dish: RuleDish, profile: Profile): Check[] {
  if (dish.allergens === null) {
    return [{ rule: "data", status: "block", message: "Allergen information is missing for this dish" }];
  }

  const checks: Check[] = [];
  const listed = dish.allergens.map(normaliseAllergen);

  if (listed.some((matches) => matches.length === 0)) {
    checks.push({ rule: "data", status: "block", message: "This dish lists an allergen we do not recognise" });
  }

  const inDish = new Set(listed.flat());
  const toAvoid = new Set(profile.allergens.flatMap(normaliseAllergen));

  for (const allergen of toAvoid) {
    const label = ALLERGEN_LABELS[allergen];
    checks.push(
      inDish.has(allergen)
        ? { rule: "allergen", status: "block", message: `Lists ${label}, which you avoid` }
        : { rule: "allergen", status: "pass", message: `No ${label} listed` },
    );
  }

  // The dataset does not track every allergen (fish, for example), so an empty
  // list says nothing about these.
  for (const name of profile.allergens) {
    if (normaliseAllergen(name).length === 0) {
      checks.push({
        rule: "allergen",
        status: "block",
        message: `Our restaurants do not tell us about "${name}", so we cannot check it`,
      });
    }
  }

  return checks;
}
