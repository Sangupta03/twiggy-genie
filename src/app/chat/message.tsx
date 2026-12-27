// One message in the chat: the user's bubble, or Genie's steps and reply.

import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { Check } from "lucide-react";
import { DishCards } from "./dish-cards";
import { OrderTracker } from "./order-tracker";
import { ToolLine } from "./tool-line";
import type { Output } from "./tool-output";

type Props = {
  message: UIMessage;
  waiting: boolean; // true when this is the newest message and Genie is done
  busy: boolean;
  onSay: (text: string) => void;
};

export function Message({ message, waiting, busy, onSay }: Props) {
  if (message.role === "user") {
    return (
      <li className="flex justify-end">
        <span className="sr-only">You said:</span>
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-leaf px-4 py-2.5 whitespace-pre-wrap text-on-leaf">{textOf(message)}</p>
      </li>
    );
  }

  const results = finishedTools(message);
  const found = results.findLast(({ name }) => name === "search_restaurants")?.answer.restaurants ?? [];
  // Once an order is prepared, the choices are only in the way.
  const showDishes = found.length > 0 && !results.some(({ name }) => name === "preview_order");
  const placed = results.find(({ answer }) => answer.status === "placed")?.answer.order_id;
  const last = results.at(-1);
  const needsYes = last?.name === "preview_order" || last?.answer.status === "needs_reconfirmation";

  return (
    <li className="space-y-4">
      <span className="sr-only">Genie said:</span>
      <div className="space-y-2">
        {message.parts.map((part, i) => (isToolUIPart(part) ? <ToolLine key={i} part={part} /> : null))}
      </div>
      {showDishes && <DishCards restaurants={found} disabled={busy} onPick={onSay} />}
      {textOf(message) && <p className="card w-fit max-w-prose rounded-tl-md px-5 py-4 leading-relaxed whitespace-pre-wrap">{textOf(message)}</p>}
      {placed && <OrderTracker orderId={placed} />}
      {waiting && needsYes && (
        <div className="flex flex-wrap gap-3">
          <button className="button" onClick={() => onSay("Yes, place it")}><Check className="size-5" aria-hidden />Yes, place it</button>
          <button className="button-quiet" onClick={() => onSay("Not yet, I want to change something")}>Change something</button>
        </div>
      )}
    </li>
  );
}

export function textOf(message: UIMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("").trim();
}

// The tools that worked in this message, in order.
function finishedTools(message: UIMessage) {
  return message.parts.flatMap((part) => {
    if (!isToolUIPart(part) || part.state !== "output-available") return [];
    const output = part.output as Output;
    return output.isError ? [] : [{ name: getToolName(part), answer: output.structuredContent ?? {} }];
  });
}
