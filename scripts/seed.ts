// Fills the database from the provided dataset. Safe to run more than once.
// Run with: npm run db:seed

import { sql } from "drizzle-orm";
import { loadDishes, loadRestaurants } from "../src/data/dataset";
import { db, pool } from "../src/db/client";
import { dishes, restaurants } from "../src/db/schema";

async function seed() {
  const restaurantRows = loadRestaurants();
  const dishRows = loadDishes();

  // A transaction means everything is saved, or nothing is.
  await db.transaction(async (tx) => {
    // If an id already exists, update that row instead of adding a copy.
    // "excluded" is the Postgres name for the new row we tried to insert.
    await tx
      .insert(restaurants)
      .values(restaurantRows)
      .onConflictDoUpdate({
        target: restaurants.id,
        set: {
          name: sql`excluded.name`,
          city: sql`excluded.city`,
          cuisine: sql`excluded.cuisine`,
          description: sql`excluded.description`,
          lat: sql`excluded.lat`,
          lng: sql`excluded.lng`,
          rating: sql`excluded.rating`,
          openHours: sql`excluded.open_hours`,
          isOpen: sql`excluded.is_open`,
          priceBand: sql`excluded.price_band`,
        },
      });

    await tx
      .insert(dishes)
      .values(dishRows)
      .onConflictDoUpdate({
        target: dishes.id,
        set: {
          restaurantId: sql`excluded.restaurant_id`,
          name: sql`excluded.name`,
          vegType: sql`excluded.veg_type`,
          jainFriendly: sql`excluded.jain_friendly`,
          allergens: sql`excluded.allergens`,
          spiceLevel: sql`excluded.spice_level`,
          price: sql`excluded.price`,
          prepMinutes: sql`excluded.prep_minutes`,
          rating: sql`excluded.rating`,
        },
      });
  });

  console.log(`Saved ${restaurantRows.length} restaurants and ${dishRows.length} dishes.`);
}

seed()
  .catch((error) => {
    console.error("Seeding failed. Nothing was saved.", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
