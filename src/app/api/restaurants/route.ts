// Search: /api/restaurants?text=dosa&maxPrice=300

import { searchRestaurants } from "@/services/catalog";
import { searchSchema } from "@/services/order-input";
import { handle } from "../handle";

export function GET(request: Request) {
  const query = Object.fromEntries(new URL(request.url).searchParams);
  return handle(async (userId) => searchRestaurants(userId, searchSchema.parse(query)));
}
