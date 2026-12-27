// Who is at the door of a Safe Table? The host is known by their login, a
// friend by the secret in their cookie. Returns null for someone new.

import { cookies } from "next/headers";
import { getCurrentUser } from "@/auth/session";
import { ServiceError } from "@/services/errors";
import { findGuestId } from "@/services/table";

const cookieName = (tableId: string) => `table_${tableId}`;

export async function whoIsThis(tableId: string): Promise<string | null> {
  const user = await getCurrentUser();
  const secret = (await cookies()).get(cookieName(tableId))?.value ?? null;
  return findGuestId(tableId, user?.id ?? null, secret);
}

export async function mustBeGuest(tableId: string): Promise<string> {
  const guestId = await whoIsThis(tableId);
  if (!guestId) throw new ServiceError("NOT_ALLOWED", "Join this table first");
  return guestId;
}

export async function rememberGuest(tableId: string, secret: string) {
  (await cookies()).set(cookieName(tableId), secret, {
    httpOnly: true, // scripts on the page cannot read it
    sameSite: "lax", // other websites cannot use it to change the table
    secure: process.env.NODE_ENV === "production",
    maxAge: 24 * 60 * 60, // one day
    path: "/",
  });
}
