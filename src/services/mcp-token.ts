// Tokens that let an AI assistant act for one user.

import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { mcpTokens } from "../db/schema";

// Returns the token once. We keep only its hash, so it cannot be shown again.
export async function createMcpToken(userId: string): Promise<string> {
  const token = `twiggy_${randomBytes(32).toString("base64url")}`;
  const row = { tokenHash: hashSecret(token), createdAt: new Date() };
  await db
    .insert(mcpTokens)
    .values({ userId, ...row })
    .onConflictDoUpdate({ target: mcpTokens.userId, set: row });
  return token;
}

export async function findUserIdByToken(token: string): Promise<string | null> {
  const [row] = await db
    .select({ userId: mcpTokens.userId })
    .from(mcpTokens)
    .where(eq(mcpTokens.tokenHash, hashSecret(token)));
  return row?.userId ?? null;
}

// A fast hash is fine here. Passwords need a slow one because people pick
// guessable passwords, but nobody can guess 32 random bytes.
export function hashSecret(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
