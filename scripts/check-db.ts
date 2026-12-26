// Compares what is really in the database with the dataset files.
// Run with: npm run db:check

import { isDeepStrictEqual } from "node:util";
import { loadDishes, loadRestaurants } from "../src/data/dataset";
import { db, pool } from "../src/db/client";
import { dishes, restaurants } from "../src/db/schema";

async function check() {
  const savedRestaurants = await db.select().from(restaurants).orderBy(restaurants.id);
  const savedDishes = await db.select().from(dishes).orderBy(dishes.id);

  console.log("Restaurants:", savedRestaurants.length);
  console.log("Dishes:", savedDishes.length);
  console.log("Closed restaurants:", savedRestaurants.filter((r) => !r.isOpen).length);
  console.log("First dish:", savedDishes[0]);

  const matches =
    isDeepStrictEqual(savedRestaurants, loadRestaurants()) &&
    isDeepStrictEqual(savedDishes, loadDishes());

  if (!matches) throw new Error("The database does not match the dataset files.");
  console.log("Every row matches the dataset files.");
}

check()
  .catch((error) => {
    console.error("Check failed.", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
