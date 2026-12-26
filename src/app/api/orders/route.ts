// GET lists your orders, POST places the one you previewed.

import { placeSchema } from "@/services/order-input";
import { listOrders, placeOrder } from "@/services/orders";
import { handle } from "../handle";
import { readBody } from "../respond";

export function GET() {
  return handle(async (userId) => ({ orders: await listOrders(userId) }));
}

export function POST(request: Request) {
  return handle(async (userId) => {
    const { confirmationId, secondYes } = await readBody(request, placeSchema);
    return placeOrder(userId, confirmationId, secondYes);
  });
}
