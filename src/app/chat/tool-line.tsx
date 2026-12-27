// Shows what Genie is doing as one short line. Click it to see the exact data.

import { getToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";
import { Check, ChevronDown, LoaderCircle, ShieldX, X } from "lucide-react";
import { describe, whyBlocked, type Output } from "./tool-output";

const WORKING: Record<string, string> = {
  search_restaurants: "Checking dishes",
  get_menu: "Reading the menu",
  add_to_cart: "Updating the cart",
  view_cart: "Looking at the cart",
  preview_order: "Preparing your order",
  place_order: "Placing the order",
  track_order: "Finding your order",
  cancel_order: "Cancelling the order",
};

export function ToolLine({ part }: { part: ToolUIPart | DynamicToolUIPart }) {
  const name = getToolName(part);
  const output = part.state === "output-available" ? (part.output as Output) : null;
  const failed = part.state === "output-error" || output?.isError;

  let line = WORKING[name] ?? "Working";
  if (output) line = describe(name, output);
  if (part.state === "output-error") line = "That step did not work";

  const Icon = failed ? X : output ? Check : LoaderCircle;
  const colours = failed ? "bg-chilli-soft text-chilli" : "bg-leaf-soft text-leaf";

  return (
    <div className="text-sm">
      <details className="group">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-2.5 rounded-lg pr-2 text-muted hover:text-ink">
          <span className={`grid size-6 place-items-center rounded-full ${colours}`}>
            <Icon className="size-3.5" strokeWidth={3} aria-hidden />
          </span>
          {line}
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <pre className="mt-2 max-h-60 overflow-auto rounded-xl border border-line bg-raised p-3 text-xs">
          {JSON.stringify({ asked: part.input, answer: output?.structuredContent ?? output?.content }, null, 2)}
        </pre>
      </details>

      {output && whyBlocked(output).map((reason) => (
        <p key={reason} className="mt-2 ml-8 flex w-fit items-center gap-2 rounded-lg bg-chilli-soft px-3 py-1.5 font-medium text-chilli">
          <ShieldX className="size-4 shrink-0" aria-hidden />
          Blocked: {reason}
        </p>
      ))}
    </div>
  );
}
