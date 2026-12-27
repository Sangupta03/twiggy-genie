"use client";

// The conversation with Genie, with the cart beside it.

import { useChat } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CartPanel } from "./cart-panel";
import { ExampleOrders } from "./example-orders";
import { Message } from "./message";

export function Chat({ userName }: { userName: string }) {
  const { messages, sendMessage, status, error } = useChat(); // talks to /api/chat
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";

  // Goes up each time a tool finishes, which tells the cart to refresh.
  const toolsDone = messages
    .flatMap((message) => message.parts)
    .filter((part) => isToolUIPart(part) && part.state === "output-available").length;

  // Keep the newest words in view.
  useEffect(() => {
    if (messages.length > 0) end.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  function say(text: string) {
    if (busy || !text.trim()) return;
    sendMessage({ text });
    setDraft("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    say(draft);
  }

  return (
    <div className="grid min-h-0 grow grid-rows-[1fr_auto] lg:grid-cols-[1fr_22rem] lg:grid-rows-1">
      <section aria-label="Chat with Genie" className="flex min-h-0 min-w-0 flex-col">
        <div className="min-h-0 grow overflow-y-auto px-4 lg:px-8">
          <div className="mx-auto max-w-4xl">
            {messages.length === 0 ? (
              <ExampleOrders userName={userName} onPick={say} />
            ) : (
              <ol className="space-y-6 py-6">
                {messages.map((message, i) => (
                  <Message
                    key={message.id}
                    message={message}
                    waiting={!busy && i === messages.length - 1}
                    busy={busy}
                    onSay={say}
                  />
                ))}
              </ol>
            )}
            {status === "submitted" && <p role="status" className="pb-6 text-muted">Genie is thinking</p>}
            {error && <p role="alert" className="mb-6 rounded-xl bg-chilli-soft px-4 py-3 text-chilli">Genie had a problem. Please try again.</p>}
            <div ref={end} />
          </div>
        </div>

        <form onSubmit={submit} className="px-4 pt-2 pb-4 lg:px-8">
          <div className="mx-auto flex max-w-4xl gap-2 rounded-2xl border border-line bg-surface p-2 focus-within:border-leaf">
            <input
              className="min-w-0 grow bg-transparent px-3 py-2 outline-none placeholder:text-muted"
              aria-label="Message to Genie"
              placeholder="Two masala dosas, not too spicy"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={1000}
              autoComplete="off"
            />
            <button className="button px-3" disabled={busy} aria-label="Send"><ArrowUp className="size-5" aria-hidden /></button>
          </div>
        </form>
      </section>

      <CartPanel changes={toolsDone} />
    </div>
  );
}
