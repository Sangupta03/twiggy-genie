// For routes that need a signed-in user.

import { getCurrentUser } from "@/auth/session";
import { failure, respond } from "./respond";

export async function handle(work: (userId: string) => Promise<unknown>) {
  const user = await getCurrentUser();
  if (!user) return failure(401, "NOT_SIGNED_IN", "Please sign in");
  return respond(() => work(user.id));
}
