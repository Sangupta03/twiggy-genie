// Reads and saves profiles. The user id must come from the session,
// never from the request, so nobody can touch another person's profile.

import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { profiles } from "../db/schema";
import { ServiceError } from "./errors";
import type { ProfileInput } from "./profile-input";

// Returns null when the user has not filled in a profile yet.
export async function getProfile(userId: string) {
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  return profile ?? null;
}

// Creates the profile the first time and updates it after that.
export async function saveProfile(userId: string, input: ProfileInput) {
  const [profile] = await db
    .insert(profiles)
    .values({ userId, ...input })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: { ...input, updatedAt: new Date() },
    })
    .returning();
  return profile;
}

// For anything about food. Without a profile we cannot check a single dish.
export async function requireProfile(userId: string) {
  const profile = await getProfile(userId);
  if (!profile) throw new ServiceError("PROFILE_MISSING", "Fill in your profile first");
  return profile;
}
