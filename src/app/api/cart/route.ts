// GET shows the cart, POST adds, PATCH sets a quantity, DELETE empties it.

import { addToCart, clearCart, setQuantity, viewCart } from "@/services/cart";
import { addSchema, setQuantitySchema } from "@/services/order-input";
import { handle } from "../handle";
import { readBody } from "../respond";

export function GET() {
  return handle(async (userId) => ({ cart: await viewCart(userId) }));
}

export function POST(request: Request) {
  return handle(async (userId) => {
    const { dishId, quantity } = await readBody(request, addSchema);
    return { cart: await addToCart(userId, dishId, quantity) };
  });
}

export function PATCH(request: Request) {
  return handle(async (userId) => {
    const { dishId, quantity } = await readBody(request, setQuantitySchema);
    return { cart: await setQuantity(userId, dishId, quantity) };
  });
}

export function DELETE() {
  return handle(async (userId) => {
    await clearCart(userId);
    return { cart: null };
  });
}
