// Example orders and cravings for the empty chat. Each one that names a dish is
// shown only if this user can really order it in their city.

import type { Meal } from "./meal-time";

export type Idea = { title: string; order: string; dish?: string };

const IDEAS: Record<Meal, Idea[]> = {
  breakfast: [
    { title: "Light start", order: "Idli sambar for breakfast", dish: "idli" },
    { title: "Crispy", order: "One masala dosa, not too spicy", dish: "masala dosa" },
    { title: "Hearty", order: "Aloo paratha for breakfast", dish: "aloo paratha" },
    { title: "In a hurry", order: "The quickest breakfast under ₹250" },
  ],
  lunch: [
    { title: "For two", order: "Masala dosa for two", dish: "masala dosa" },
    { title: "Feeling spicy", order: "Something spicy under ₹300" },
    { title: "Quick lunch", order: "A light lunch in 35 minutes" },
  ],
  snacks: [
    { title: "Chaat time", order: "Pani puri for two", dish: "pani puri" },
    { title: "Sweet tooth", order: "Gulab jamun under ₹200", dish: "gulab jamun" },
    { title: "With chai", order: "Something crispy under ₹200" },
  ],
  dinner: [
    { title: "Biryani night", order: "Biryani for two", dish: "biryani" },
    { title: "Comfort food", order: "A filling dinner under ₹400" },
    { title: "Easy on me", order: "A mild dinner, nothing spicy" },
  ],
  "late night": [
    { title: "Midnight craving", order: "The quickest thing under ₹300" },
    { title: "Keep it light", order: "Something light and mild" },
  ],
};

// These name no dish, so they work for everyone.
const ALWAYS: Idea[] = [
  { title: "Surprise me", order: "Your best rated dish under ₹300" },
  { title: "Fast please", order: "Something that arrives in 25 minutes" },
];

const CRAVINGS = [
  "Dosa", "Biryani", "Paneer", "Noodles", "Puri", "Paratha", "Rice", "Salad", "Chicken", "Khichdi", "Pav Bhaji", "Gulab Jamun",
];

const TICKETS = 3;
const MAX_CRAVINGS = 6;

export function pickIdeas(meal: Meal, dishNames: string[]): Idea[] {
  const possible = [...IDEAS[meal], ...ALWAYS].filter(({ dish }) => !dish || isSold(dish, dishNames));
  return possible.slice(0, TICKETS);
}

export function pickCravings(dishNames: string[]): string[] {
  return CRAVINGS.filter((craving) => isSold(craving, dishNames)).slice(0, MAX_CRAVINGS);
}

const isSold = (dish: string, dishNames: string[]) =>
  dishNames.some((name) => name.toLowerCase().includes(dish.toLowerCase().replace(/s$/, "")));
