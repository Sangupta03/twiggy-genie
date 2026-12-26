// Who is making this request? Returns null when nobody is signed in.

import { headers } from "next/headers";
import { auth } from "./server";

export async function getCurrentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}
