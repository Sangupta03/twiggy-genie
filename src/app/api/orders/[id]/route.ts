import { trackOrder } from "@/services/orders";
import { handle } from "../../handle";

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async (userId) => trackOrder(userId, (await params).id));
}
