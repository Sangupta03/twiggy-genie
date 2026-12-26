// The door for AI assistants. Every request must carry a user's token.

import { withMcpAuth } from "mcp-handler";
import { findUserIdByToken } from "../../services/mcp-token";
import { handleMcp } from "./server";

const handler = withMcpAuth(
  (request) => handleMcp(request, String(request.auth?.extra?.userId)),
  async (_request, token) => {
    const userId = token ? await findUserIdByToken(token) : null;
    if (!token || !userId) return undefined;
    return { token, clientId: "personal-token", scopes: [], extra: { userId } };
  },
  { required: true },
);

export { handler as GET, handler as POST, handler as DELETE };
