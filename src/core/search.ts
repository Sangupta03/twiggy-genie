// Does a dish match what the user searched for? Safety is checked separately.

export type SearchFilters = {
  text?: string; // words from the dish, restaurant or cuisine name
  maxPrice?: number;
  maxEtaMinutes?: number;
  minSpice?: number;
  maxSpice?: number;
  minRating?: number;
};

export type SearchableDish = {
  name: string;
  restaurantName: string;
  cuisine: string;
  price: number;
  etaMinutes: number;
  spiceLevel: number;
  rating: number;
};

export function matchesSearch(dish: SearchableDish, filters: SearchFilters): boolean {
  return (
    matchesText(dish, filters.text ?? "") &&
    dish.price <= (filters.maxPrice ?? Infinity) &&
    dish.etaMinutes <= (filters.maxEtaMinutes ?? Infinity) &&
    dish.spiceLevel >= (filters.minSpice ?? 0) &&
    dish.spiceLevel <= (filters.maxSpice ?? Infinity) &&
    dish.rating >= (filters.minRating ?? 0)
  );
}

// Every word must appear somewhere, so "paneer biryanis" finds "Paneer Biryani".
function matchesText(dish: SearchableDish, text: string): boolean {
  const target = `${dish.name} ${dish.restaurantName} ${dish.cuisine}`.toLowerCase();
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => target.includes(word.replace(/s$/, "")));
}
