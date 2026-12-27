// Pushes order tracking to the browser (Server-Sent Events). The browser opens
// this once and listens. We speak only when something changes.

import { getCurrentUser } from "@/auth/session";
import { followOrder } from "@/services/follow-order";
import { trackOrder } from "@/services/orders";
import { failure, respond } from "../../../respond";

export const maxDuration = 60; // seconds, then Vercel ends the connection

const LOOK_EVERY = 2_000; // milliseconds
const STOP_AFTER = 50_000; // before Vercel does. The browser reconnects by itself

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return failure(401, "NOT_SIGNED_IN", "Please sign in");
  const { id } = await params;

  // A clear error now is better than a stream that never says anything.
  const first = await respond(() => trackOrder(user.id, id));
  if (!first.ok) return first;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text));
      try {
        send("retry: 1000\n\n"); // reconnect after one second
        const options = { every: LOOK_EVERY, stopAfter: STOP_AFTER, signal: request.signal };
        for await (const order of followOrder(user.id, id, options)) {
          send(`data: ${JSON.stringify(order)}\n\n`);
        }
        controller.close();
      } catch (error) {
        if (!request.signal.aborted) console.error(error);
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" },
  });
}
