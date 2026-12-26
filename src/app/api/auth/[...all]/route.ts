// Better Auth answers every address that starts with /api/auth.

import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/auth/server";

export const { GET, POST } = toNextJsHandler(auth);
