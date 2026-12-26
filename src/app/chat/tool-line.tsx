// Shows what Genie is doing as one short line. Click it to see the details.

import { getToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";

// The parts of a tool's answer that we use here.
type Output = {
  isError?: boolean;
  content?: { text?: string }[];
  structuredContent?: {
    checked_dishes?: number;
    safe_matches?: number;
    restaurant?: { name: string };
    cart?: { total: number; items: { quantity: number }[] } | null;
    status?: string;
    state?: string;
  };
};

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

  let line = WORKING[name] ?? "Working";
  if (output) line = describe(name, output);
  if (part.state === "output-error") line = "That step did not work";

  return (
    <details className="my-1 text-sm">
      <summary className="cursor-pointer">{line}</summary>
      <pre className="mt-1 max-h-60 overflow-auto rounded-md bg-surface p-3 text-xs">
        {JSON.stringify({ asked: part.input, answer: output?.structuredContent ?? output?.content }, null, 2)}
      </pre>
    </details>
  );
}

export function describe(name: string, output: Output): string {
  if (output.isError) return describeError(output);

  const answer = output.structuredContent ?? {};
  switch (name) {
    case "search_restaurants":
      return `Checked ${answer.checked_dishes} dishes, ${answer.safe_matches} match`;
    case "get_menu":
      return `Read the menu of ${answer.restaurant?.name}`;
    case "add_to_cart":
    case "view_cart":
      return answer.cart ? `Cart: ${countItems(answer.cart.items)}, ₹${answer.cart.total}` : "The cart is empty";
    case "preview_order":
      return `Prepared your order: ₹${answer.cart?.total}`;
    case "place_order":
      return answer.status === "placed" ? "Order placed" : "Not placed yet: needs your second yes";
    case "track_order":
    case "cancel_order":
      return `Order status: ${answer.state?.toLowerCase().replaceAll("_", " ")}`;
    default:
      return "Done";
  }
}

function countItems(items: { quantity: number }[]): string {
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return count === 1 ? "1 item" : `${count} items`;
}

// Our server sends errors as JSON text. Genie's own STOP message is plain text.
function describeError(output: Output): string {
  try {
    const { error } = JSON.parse(output.content?.[0]?.text ?? "");
    return `Not possible: ${error.message}`;
  } catch {
    return "Waiting for your reply";
  }
}
