"use client";

// The conversation with Genie.

import { useChat } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import { useState, type FormEvent } from "react";
import { CartPanel } from "./cart-panel";
import { ToolLine } from "./tool-line";

export function Chat() {
  const { messages, sendMessage, status, error } = useChat(); // talks to /api/chat
  const [draft, setDraft] = useState("");
  const busy = status === "submitted" || status === "streaming";
  const toolsDone = messages
  .flatMap((message) => message.parts)
  .filter((part) => isToolUIPart(part) && part.state === "output-available").length;

  function send(event: FormEvent) {
    event.preventDefault();
    if (busy || !draft.trim()) return;
    sendMessage({ text: draft });
    setDraft("");
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 p-4 pb-24 lg:grid-cols-[1fr_22rem]">
    <section>
      <ol className="space-y-4">
        {messages.map((message) => (
          <li key={message.id} className={message.role === "user" ? "text-right" : ""}>
            <span className="sr-only">{message.role === "user" ? "You said:" : "Genie said:"}</span>
            {message.parts.map((part, i) =>
              part.type === "text" ? (
                <p key={i} className="inline-block whitespace-pre-wrap rounded-md bg-surface px-4 py-2 text-left">
                  {part.text}
                </p>
              ) : isToolUIPart(part) ? <ToolLine key={i} part={part} /> : null,
            )}
          </li>
        ))}
      </ol>

      {status === "submitted" && <p role="status" className="mt-4">Genie is thinking</p>}
      {error && <p role="alert" className="mt-4 text-chilli">Genie had a problem. Please try again.</p>}

      <form onSubmit={send} className="mt-6 flex items-end gap-2">
        <label className="grow">
          Message to Genie
          <input
            className="field"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={1000}
            autoComplete="off"
          />
        </label>
        <button className="button" disabled={busy}>Send</button>
      </form>
      </section>
      <CartPanel changes={toolsDone} />
    </div>
  );
}
