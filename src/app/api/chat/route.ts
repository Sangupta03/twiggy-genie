// The chat page sends the conversation here, and Genie's reply streams back.

import { createAgentUIStreamResponse } from "ai";
import { z } from "zod";
import { createGenie } from "@/agent/genie";
import { getCurrentUser } from "@/auth/session";
import { ServiceError } from "@/services/errors";
import { requireProfile } from "@/services/profile";
import { failure } from "../respond";

export const maxDuration = 60; // seconds

const MAX_MESSAGES = 20; // older ones are dropped, to limit cost
const MAX_BODY = 500_000; // characters

const bodySchema = z.object({
  messages: z.array(z.looseObject({ role: z.enum(["user", "assistant"]) })).min(1),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return failure(401, "NOT_SIGNED_IN", "Please sign in");

  const text = await request.text();
  const body = text.length <= MAX_BODY ? bodySchema.safeParse(parseJson(text)) : null;
  if (!body?.success) return failure(400, "INVALID_INPUT", "Genie could not read that message");

  try {
    // The conversation must start with something the user said.
    const recent = body.data.messages.slice(-MAX_MESSAGES);
    const uiMessages = recent.slice(recent.findIndex((message) => message.role === "user"));

    return await createAgentUIStreamResponse({
      agent: await createGenie(await requireProfile(user.id)),
      uiMessages,
      abortSignal: request.signal,
      timeout: 50_000, // stop before Vercel does, so the user sees a clear message
      onError: (error) => {
        console.error(error);
        return "Genie had a problem. Please try again.";
      },
    });
  } catch (error) {
    if (error instanceof ServiceError) return failure(409, error.code, error.message);
    console.error(error);
    return failure(500, "SERVER_ERROR", "Something went wrong");
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
