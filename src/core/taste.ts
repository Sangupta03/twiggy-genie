// Squeezes a user's past orders into a short note about what they like.

export type PastItem = {
  orderId: string;
  dishName: string;
  restaurantName: string;
  cuisine: string;
  spiceLevel: number; // 0 to 5
};

export type Taste = {
  usualDishes: string[]; // the most ordered first
  usualRestaurant: string | null;
  usualCuisine: string | null;
  usualSpice: "mild" | "medium" | "hot" | null;
};

const HABIT = 2; // ordering something once is not a habit
const MAX_DISHES = 3;

export function findTaste(items: PastItem[]): Taste {
  return {
    usualDishes: habits(items, (item) => withoutSize(item.dishName)).slice(0, MAX_DISHES),
    usualRestaurant: habits(items, (item) => item.restaurantName)[0] ?? null,
    usualCuisine: habits(items, (item) => item.cuisine)[0] ?? null,
    usualSpice: averageSpice(items),
  };
}

// What appears in at least two different orders, most frequent first.
function habits(items: PastItem[], getName: (item: PastItem) => string): string[] {
  const ordersByName = new Map<string, Set<string>>();
  for (const item of items) {
    const name = getName(item);
    ordersByName.set(name, (ordersByName.get(name) ?? new Set()).add(item.orderId));
  }
  return [...ordersByName]
    .filter(([, orders]) => orders.size >= HABIT)
    .sort(([, a], [, b]) => b.size - a.size)
    .map(([name]) => name);
}

function averageSpice(items: PastItem[]): Taste["usualSpice"] {
  const orders = new Set(items.map((item) => item.orderId));
  if (orders.size < HABIT) return null;

  const average = items.reduce((sum, item) => sum + item.spiceLevel, 0) / items.length;
  if (average < 2) return "mild";
  return average < 3.5 ? "medium" : "hot";
}

// "Masala Dosa (Large)" and "Masala Dosa" are the same favourite.
function withoutSize(name: string): string {
  return name.replace(/ \((Combo|Large|Regular|Special)\)$/, "");
}
