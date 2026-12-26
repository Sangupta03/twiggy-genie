// Runs one tool and turns the answer, or the problem, into MCP's format.

import type { CallToolResult, ServerContext } from "@modelcontextprotocol/server";
import type { z } from "zod";
import { ServiceError } from "../../services/errors";

export async function runTool(
  ctx: ServerContext,
  output: z.ZodObject,
  work: (userId: string) => Promise<unknown>,
): Promise<CallToolResult> {
  try {
    // Set by the token check in route.ts. No tool accepts a user id.
    const userId = ctx.http?.authInfo?.extra?.userId;
    if (typeof userId !== "string") return failure("NOT_SIGNED_IN", "A valid token is needed");

    // parse() also removes any field the schema does not promise.
    const answer = output.parse(toSnakeCase(await work(userId)));
    return { content: [text(answer)], structuredContent: answer };
  } catch (error) {
    if (error instanceof ServiceError) return failure(error.code, error.message, error.checks);
    // Our bug. Log it here, but do not send database details to the AI.
    console.error(error);
    return failure("SERVER_ERROR", "Something went wrong");
  }
}

function failure(code: string, message: string, checks: unknown[] = []): CallToolResult {
  return { isError: true, content: [text({ error: { code, message, checks } })] };
}

function text(value: unknown) {
  return { type: "text" as const, text: JSON.stringify(value) };
}

// Our code writes dishId, but the tools use dish_id like their own names.
function toSnakeCase(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(toSnakeCase);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
      toSnakeCase(inner),
    ]),
  );
}
