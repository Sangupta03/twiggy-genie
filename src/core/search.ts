// Does a dish match what the user searched for? Safety is checked separately.

export type SearchFilters = {
  text?: string; // words from the dish, restaurant or cuisine name
  cuisine?: string;
  vegOnly?: boolean; // for people who eat everything, but not today
  maxPrice?: number;
  maxEtaMinutes?: number;
  minSpice?: number;
  maxSpice?: number;
  minRating?: number;
  // True when the words are food, such as "dosa". Then a restaurant called
  // "Dosa Cafe" that sells no dosa is not a match.
  isFood?: boolean;
};

export type SearchableDish = {
  name: string;
  restaurantName: string;
  cuisine: string;
  vegType: "veg" | "egg" | "nonveg" | null;
  price: number;
  etaMinutes: number;
  spiceLevel: number;
  rating: number;
};

export function matchesSearch(dish: SearchableDish, filters: SearchFilters): boolean {
  return (
    matchesText(dish, filters.text ?? "", filters.isFood ?? false) &&
    (!filters.cuisine || dish.cuisine.toLowerCase() === filters.cuisine.toLowerCase().trim()) &&
    (!filters.vegOnly || dish.vegType === "veg") &&
    dish.price <= (filters.maxPrice ?? Infinity) &&
    dish.etaMinutes <= (filters.maxEtaMinutes ?? Infinity) &&
    dish.spiceLevel >= (filters.minSpice ?? 0) &&
    dish.spiceLevel <= (filters.maxSpice ?? Infinity) &&
    dish.rating >= (filters.minRating ?? 0)
  );
}

// Every word must appear somewhere, so "paneer biryanis" finds "Paneer Biryani".
function matchesText(dish: SearchableDish, text: string, isFood: boolean): boolean {
  const restaurant = isFood ? "" : dish.restaurantName;
  const target = `${dish.name} ${restaurant} ${dish.cuisine}`.toLowerCase();
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => target.includes(word.replace(/s$/, "")));
}

// Is every word part of some dish or cuisine name?
export function isAboutFood(text: string, foodNames: string[]): boolean {
  const known = foodNames.join(" ").toLowerCase();
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length > 0 && words.every((word) => known.includes(word.replace(/s$/, "")));
}
