// Login in the browser. It calls our own /api/auth routes.

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();
