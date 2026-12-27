import { rememberGuest, whoIsThis } from "@/app/table/who";
import { joinTable } from "@/services/table";
import { guestSchema } from "@/services/table-input";
import { readBody, respond } from "../../../respond";

export function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return respond(async () => {
    const { id } = await params;
    const guest = await readBody(request, guestSchema);
    // Pressing the button twice must not create two guests.
    if (!(await whoIsThis(id))) await rememberGuest(id, await joinTable(id, guest));
    return { joined: true };
  });
}
