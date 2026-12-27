// POST adds a dish to the table, DELETE removes one.

import { mustBeGuest } from "@/app/table/who";
import { addTableItem, removeTableItem } from "@/services/table";
import { addItemSchema, removeItemSchema } from "@/services/table-input";
import { readBody, respond } from "../../../respond";

type Context = { params: Promise<{ id: string }> };

export function POST(request: Request, { params }: Context) {
  return respond(async () => {
    const { id } = await params;
    await addTableItem(id, await mustBeGuest(id), await readBody(request, addItemSchema));
    return { added: true };
  });
}

export function DELETE(request: Request, { params }: Context) {
  return respond(async () => {
    const { id } = await params;
    const { itemId } = await readBody(request, removeItemSchema);
    await removeTableItem(id, await mustBeGuest(id), itemId);
    return { removed: true };
  });
}
