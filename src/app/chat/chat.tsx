"use client";

// The conversation with Genie, with the cart beside it.

import { useChat } from "@ai-sdk/react";
import { isToolUIPart } from "ai";
import { ArrowUp, Mic, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CartPanel } from "./cart-panel";
import { ExampleOrders } from "./example-orders";
import { Message, textOf } from "./message";
import { speak, stopSpeaking, useVoiceInput, type VoiceLanguage } from "./voice";
import type { Meal } from "@/core/meal-time";

const iconButton =
  "grid size-11 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-ink aria-pressed:bg-turmeric aria-pressed:text-[#17211b]";

export function Chat({ userName, meal }: { userName: string; meal: Meal }) {
  const [draft, setDraft] = useState("");
  const [readAloud, setReadAloud] = useState(false);
  const readAloudNow = useRef(false); // the same value, for code that runs later
  const { messages, sendMessage, status, error } = useChat({
    // talks to /api/chat
    onFinish: ({ message }) => {
      if (readAloudNow.current) speak(textOf(message));
    },
  });
  // What we heard goes in the box, not straight to Genie. A misheard word
  // could otherwise become a "yes" to an order.
  const [heard, setHeard] = useState(false);
  const [language, setLanguage] = useState<VoiceLanguage>("en-IN");
  const voice = useVoiceInput(language, (words) => {
    setDraft(words.charAt(0).toUpperCase() + words.slice(1));
    setHeard(true);
  });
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
    setHeard(false);
  }

  function toggleReadAloud() {
    readAloudNow.current = !readAloud;
    setReadAloud(!readAloud);
    stopSpeaking();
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
              <ExampleOrders userName={userName} meal={meal} onPick={say} />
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
          {heard && !voice.listening && <p role="status" className="mx-auto mb-2 flex max-w-4xl items-center gap-2 text-sm font-medium text-leaf"><Mic className="size-4" aria-hidden />I heard this. Check it, then send.</p>}
          {voice.problem && <p role="alert" className="mx-auto mb-2 max-w-4xl text-sm text-chilli">{voice.problem}</p>}
          <div className="mx-auto flex max-w-4xl flex-wrap justify-end gap-2 rounded-2xl border border-line bg-surface p-2 focus-within:border-leaf">
            <input
              className="min-w-0 grow basis-full bg-transparent px-3 py-2 outline-none sm:basis-0 placeholder:text-muted"
              aria-label="Message to Genie"
              placeholder={voice.listening ? "Listening" : "Two masala dosas, not too spicy"}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={1000}
              autoComplete="off"
            />
            <button type="button" className={iconButton} aria-pressed={readAloud} onClick={toggleReadAloud} aria-label="Read replies aloud" title="Read replies aloud">
              {readAloud ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
            </button>
            {voice.supported && (
              <button type="button" className={`${iconButton} text-sm font-bold`} onClick={() => setLanguage(language === "en-IN" ? "hi-IN" : "en-IN")} aria-label={language === "en-IN" ? "Listening for English. Switch to Hindi" : "Listening for Hindi. Switch to English"} title="Language you speak">
                {language === "en-IN" ? "EN" : "हिं"}
              </button>
            )}
            {voice.supported && (
              <button type="button" className={iconButton} aria-pressed={voice.listening} onClick={voice.listening ? voice.stop : voice.start} aria-label="Speak to Genie" title="Speak to Genie">
                <Mic className="size-5" aria-hidden />
              </button>
            )}
            <button className="button px-3" disabled={busy} aria-label="Send"><ArrowUp className="size-5" aria-hidden /></button>
          </div>
        </form>
      </section>

      <CartPanel changes={toolsDone} />
    </div>
  );
}
