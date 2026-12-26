// Creates a fresh customer for the automated tests. It is an ordinary user,
// so every safety rule applies to it in the ordinary way.

import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { db } from "../db/client";
import { user } from "../db/schema";
import { createMcpToken } from "./mcp-token";
import { saveProfile } from "./profile";
import { profileSchema } from "./profile-input";

// The same checks as the profile form. The tests send no address, and may
// leave out the budget.
export const evalSchema = profileSchema
  .omit({ address: true })
  .extend({ budget: profileSchema.shape.budget.default(null) });

export async function createEvalUser(input: z.infer<typeof evalSchema>): Promise<string> {
  const id = `eval-${randomUUID()}`;
  // Nobody can sign in as this user: it has no password.
  await db.insert(user).values({ id, name: "Test customer", email: `${id}@example.invalid` });
  await saveProfile(id, { ...input, address: `Test address, ${input.city}` });
  return createMcpToken(id);
}
