// GET reads your profile, PUT saves it.

import { z } from "zod";
import { getCurrentUser } from "@/auth/session";
import { getProfile, saveProfile } from "@/services/profile";
import { profileSchema } from "@/services/profile-input";

const notSignedIn = () =>
  Response.json({ error: { code: "NOT_SIGNED_IN", message: "Please sign in" } }, { status: 401 });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return notSignedIn();
  return Response.json({ profile: await getProfile(user.id) });
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return notSignedIn();

  // Broken JSON becomes null, which the check below rejects.
  const body: unknown = await request.json().catch(() => null);
  const result = profileSchema.safeParse(body);
  if (!result.success) {
    return Response.json(
      {
        error: {
          code: "INVALID_PROFILE",
          message: "Please fix the marked fields",
          fields: z.flattenError(result.error).fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  return Response.json({ profile: await saveProfile(user.id, result.data) });
}
