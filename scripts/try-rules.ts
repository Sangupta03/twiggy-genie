// Try the safety rules by hand, using real dishes.
// npm run try:rules -- <dish id> <diet> <allergens or none> <quantity> <budget>
// Example: npm run try:rules -- D0001 veg peanut,milk 2 500

import { checkCart, decide } from "../src/core/cart-rules";
import type { Diet } from "../src/core/types";
import { loadDishes, loadRestaurants } from "../src/data/dataset";

const [dishId, diet = "veg", allergens = "none", quantity = "1", budget] = process.argv.slice(2);

const dish = loadDishes().find((d) => d.id === dishId);
if (!dish) {
  console.error("Please give a dish id from D0001 to D3000.");
  process.exit(1);
}
const restaurant = loadRestaurants().find((r) => r.id === dish.restaurantId)!;

const profile = {
  diet: diet as Diet,
  allergens: allergens === "none" ? [] : allergens.split(","),
  budget: budget === undefined ? null : Number(budget),
};
const place = { isOpen: restaurant.isOpen, inUserCity: true };
const result = checkCart([{ dish, quantity: Number(quantity) }], profile, place);

console.log(`${dish.name} x ${quantity} from ${restaurant.name}: ₹${result.total}`);
for (const check of [...result.lines.flat(), ...result.order]) {
  console.log(`  ${check.status.toUpperCase().padEnd(8)} ${check.message}`);
}
console.log(`Without a second yes: ${decide(result, false)}`);
console.log(`With a second yes:    ${decide(result, true)}`);
