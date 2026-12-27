// Only the host can do this, so it needs a signed-in user.

import { previewTable } from "@/services/table-order";
import { handle } from "../../../handle";

export function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async (userId) => previewTable(userId, (await params).id));
}
