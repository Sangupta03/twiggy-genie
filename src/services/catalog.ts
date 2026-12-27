// Search and menus. Restaurant descriptions are never read here, because some
// contain hidden commands meant for the AI.

import { and, eq } from "drizzle-orm";
import { CITY_CENTRES } from "../core/cities";
import { checkDish } from "../core/dish-rules";
import { etaMinutes } from "../core/eta";
import { isAboutFood, matchesSearch, type SearchFilters } from "../core/search";
import { correctSpelling } from "../core/spelling";
import { db } from "../db/client";
import { dishes, restaurants } from "../db/schema";
import { ServiceError } from "./errors";
import { requireProfile } from "./profile";

const MAX_RESTAURANTS = 10;
const MAX_DISHES_EACH = 3;

const restaurantColumns = {
  id: restaurants.id,
  name: restaurants.name,
  city: restaurants.city,
  cuisine: restaurants.cuisine,
  rating: restaurants.rating,
  openHours: restaurants.openHours,
  isOpen: restaurants.isOpen,
  priceBand: restaurants.priceBand,
  lat: restaurants.lat,
  lng: restaurants.lng,
};

// Searches open restaurants in the user's city. Only safe dishes are offered,
// and blocked ones are counted by reason so the user can be told why.
export async function searchRestaurants(userId: string, asked: SearchFilters) {
  const profile = await requireProfile(userId);
  const address = CITY_CENTRES[profile.city];

  const rows = await db
    .select({ dish: dishes, restaurant: restaurantColumns })
    .from(dishes)
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(eq(restaurants.city, profile.city));

  const foodNames = await listFoodNames();
  const typed = (asked.text ?? "").toLowerCase().trim();
  const isRestaurant = rows.some(({ restaurant }) => typed && restaurant.name.toLowerCase().includes(typed));
  // Restaurant names are left out of the known words, or "spicy" would become
  // "Spice House". A search by restaurant name still works if spelled right.
  const text = isRestaurant ? typed : correctSpelling(typed, foodNames);
  const cuisine = asked.cuisine && correctSpelling(asked.cuisine, foodNames);
  const filters = { ...asked, text, cuisine, isFood: isAboutFood(text, foodNames) };

  const blocked: Record<string, number> = {};
  const found = new Map<string, ReturnType<typeof newResult>>();
  let safeCount = 0;

  for (const { dish, restaurant } of rows) {
    const eta = etaMinutes([dish.prepMinutes], restaurant, address);
    const searchable = {
      ...dish,
      restaurantName: restaurant.name,
      cuisine: restaurant.cuisine,
      etaMinutes: eta,
    };
    if (!restaurant.isOpen || !matchesSearch(searchable, filters)) continue;

    const checks = checkDish(dish, profile);
    const problems = checks.filter((check) => check.status === "block");
    if (problems.length > 0) {
      for (const { message } of problems) blocked[message] = (blocked[message] ?? 0) + 1;
      continue;
    }

    safeCount += 1;
    const result = found.get(restaurant.id) ?? newResult(restaurant);
    result.dishes.push({ ...describeDish(dish), etaMinutes: eta, checks });
    found.set(restaurant.id, result);
  }

  const best = [...found.values()].sort((a, b) => b.rating - a.rating).slice(0, MAX_RESTAURANTS);
  for (const result of best) {
    result.dishes = result.dishes.sort((a, b) => b.rating - a.rating).slice(0, MAX_DISHES_EACH);
  }

  return {
    city: profile.city,
    correctedTo: text === typed ? null : text,
    checkedDishes: rows.length,
    safeMatches: safeCount,
    blocked,
    restaurants: best,
  };
}

// Every kind of food in all six cities. Someone in Delhi may ask for a dosa,
// and we should know the word even if nobody there sells one.
async function listFoodNames(): Promise<string[]> {
  const names = await db.selectDistinct({ name: dishes.name }).from(dishes);
  const cuisines = await db.selectDistinct({ name: restaurants.cuisine }).from(restaurants);
  return [...names, ...cuisines].map((row) => row.name);
}

// What this user could really order now. Used to suggest only things that exist.
export async function listSafeDishNames(userId: string): Promise<string[]> {
  const profile = await requireProfile(userId);
  const rows = await db
    .select({ dish: dishes })
    .from(dishes)
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(and(eq(restaurants.city, profile.city), eq(restaurants.isOpen, true)));
  const safe = rows.filter(({ dish }) => checkDish(dish, profile).every((check) => check.status !== "block"));
  return [...new Set(safe.map(({ dish }) => dish.name))];
}

// The full menu, with a safety verdict on every dish.
export async function getMenu(userId: string, restaurantId: string) {
  const profile = await requireProfile(userId);

  const [restaurant] = await db
    .select(restaurantColumns)
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId));
  if (!restaurant) throw new ServiceError("RESTAURANT_NOT_FOUND", "No restaurant has that id");

  const menu = await db.select().from(dishes).where(eq(dishes.restaurantId, restaurantId)).orderBy(dishes.id);
  const inUserCity = restaurant.city === profile.city;

  return {
    restaurant: { ...describeRestaurant(restaurant), openHours: restaurant.openHours, isOpen: restaurant.isOpen, inUserCity },
    dishes: menu.map((dish) => {
      const checks = checkDish(dish, profile);
      return {
        ...describeDish(dish),
        // An ETA from another city would be meaningless.
        etaMinutes: inUserCity
          ? etaMinutes([dish.prepMinutes], restaurant, CITY_CENTRES[profile.city])
          : null,
        allowed: checks.every((check) => check.status !== "block"),
        checks,
      };
    }),
  };
}

type RestaurantRow = Pick<
  typeof restaurants.$inferSelect,
  "id" | "name" | "city" | "cuisine" | "rating" | "priceBand"
>;

function describeRestaurant({ id, name, city, cuisine, rating, priceBand }: RestaurantRow) {
  return { id, name, city, cuisine, rating, priceBand };
}

function describeDish({ id, name, price, spiceLevel, rating }: typeof dishes.$inferSelect) {
  return { id, name, price, spiceLevel, rating };
}

type FoundDish = ReturnType<typeof describeDish> & {
  etaMinutes: number;
  checks: ReturnType<typeof checkDish>;
};

function newResult(restaurant: RestaurantRow) {
  return { ...describeRestaurant(restaurant), dishes: [] as FoundDish[] };
}
