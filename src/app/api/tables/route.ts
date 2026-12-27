import { createTable } from "@/services/table";
import { createTableSchema } from "@/services/table-input";
import { handle } from "../handle";
import { readBody } from "../respond";

export function POST(request: Request) {
  return handle(async (userId) => {
    const { restaurantId } = await readBody(request, createTableSchema);
    return { id: await createTable(userId, restaurantId) };
  });
}
