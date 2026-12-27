// Turns a short recording into text. Gemini listens, because browsers can only
// hear one language at a time and people here mix Hindi and English.

import { generateText } from "ai";
import { chooseModel } from "@/agent/genie";
import { getCurrentUser } from "@/auth/session";
import { failure, respond } from "../respond";

export const maxDuration = 30; // seconds

const MAX_BYTES = 1_100_000; // a little more than 30 seconds

const TASK = `First decide whether a person is speaking in this recording. If there is only silence or noise, write only: NOTHING
Otherwise write down exactly what they say. They may mix Hindi and English.
Use English letters only, also for Hindi words, the way people type them in a chat, such as "aap kaise ho".
Do not translate, answer, explain or add anything they did not say.`;

export async function POST(request: Request) {
  if (!(await getCurrentUser())) return failure(401, "NOT_SIGNED_IN", "Please sign in");

  const sound = new Uint8Array(await request.arrayBuffer());
  if (sound.length === 0 || sound.length > MAX_BYTES) {
    return failure(400, "INVALID_INPUT", "Please record up to 30 seconds");
  }

  return respond(async () => {
    const { text } = await generateText({
      model: chooseModel(),
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: TASK },
            { type: "file", data: sound, mediaType: "audio/wav" },
          ],
        },
      ],
      abortSignal: AbortSignal.timeout(25_000),
    });
    return { text: text.trim() === "NOTHING" ? "" : text.trim() };
  });
}
