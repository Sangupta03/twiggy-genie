// The whole table, only for people who have joined it.

import { mustBeGuest } from "@/app/table/who";
import { db } from "@/db/client";
import { viewTable } from "@/services/table";
import { respond } from "../../respond";

export function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return respond(async () => {
    const { id } = await params;
    const me = await mustBeGuest(id);
    return { me, table: await viewTable(db, id) };
  });
}
