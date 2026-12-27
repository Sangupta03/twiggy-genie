import { placeSchema } from "@/services/order-input";
import { placeTableOrder } from "@/services/table-order";
import { handle } from "../../../handle";
import { readBody } from "../../../respond";

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async (userId) => {
    const { confirmationId, secondYes } = await readBody(request, placeSchema);
    return placeTableOrder(userId, (await params).id, confirmationId, secondYes);
  });
}
