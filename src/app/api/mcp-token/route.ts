import { createMcpToken } from "@/services/mcp-token";
import { handle } from "../handle";

export function POST() {
  return handle(async (userId) => ({ token: await createMcpToken(userId) }));
}
