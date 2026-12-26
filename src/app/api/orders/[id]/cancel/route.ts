import { cancelOrder } from "@/services/orders";
import { handle } from "../../../handle";

export function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async (userId) => cancelOrder(userId, (await params).id));
}
