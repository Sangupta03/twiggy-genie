// Shared by the food routes: find the user, run the work, and turn known
// problems into clear JSON errors.

import { z } from "zod";
import { getCurrentUser } from "@/auth/session";
import { ServiceError } from "@/services/errors";

export async function handle(work: (userId: string) => Promise<unknown>) {
  const user = await getCurrentUser();
  if (!user) return failure(401, "NOT_SIGNED_IN", "Please sign in");

  try {
    return Response.json(await work(user.id));
  } catch (error) {
    if (error instanceof ServiceError) {
      const status = error.code.endsWith("_NOT_FOUND") ? 404 : 409;
      return failure(status, error.code, error.message, { checks: error.checks });
    }
    if (error instanceof z.ZodError) {
      const { fieldErrors } = z.flattenError(error);
      return failure(400, "INVALID_INPUT", "Please check what you sent", { fields: fieldErrors });
    }
    // Anything else is our bug. Log it, but do not show the details.
    console.error(error);
    return failure(500, "SERVER_ERROR", "Something went wrong");
  }
}

// Broken JSON becomes null, which the route's schema then rejects.
export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  return schema.parse(await request.json().catch(() => null));
}

function failure(status: number, code: string, message: string, details: object = {}) {
  return Response.json({ error: { code, message, ...details } }, { status });
}
