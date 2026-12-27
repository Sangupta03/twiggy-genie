// Turns the answers of Genie's tools into words a person can read.

import type { Check } from "@/core/types";

export type FoundDish = {
  id: string;
  name: string;
  price: number;
  rating: number;
  spice_level: number;
  eta_minutes: number | null;
};

// The parts of a tool's answer that the page uses.
export type Output = {
  isError?: boolean;
  content?: { text?: string }[];
  structuredContent?: {
    corrected_to?: string | null;
    checked_dishes?: number;
    safe_matches?: number;
    blocked?: { reason: string; count: number }[];
    restaurants?: { id: string; name: string; dishes: FoundDish[] }[];
    restaurant?: { name: string };
    cart?: { total: number; items: { quantity: number }[] } | null;
    status?: string;
    order_id?: string;
    state?: string;
  };
};

export function describe(name: string, output: Output): string {
  if (output.isError) {
    const error = readError(output);
    // Our server sends errors as JSON. Genie's own STOP message is plain text.
    return error ? `Not possible: ${error.message}` : "Waiting for your reply";
  }

  const answer = output.structuredContent ?? {};
  switch (name) {
    case "search_restaurants":
      return `Checked ${answer.checked_dishes} dishes${answer.corrected_to ? ` for "${answer.corrected_to}"` : ""}, ${answer.safe_matches} match`;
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

// The reasons a safety rule gave, from a search or from a refused dish.
export function whyBlocked(output: Output): string[] {
  const left = output.structuredContent?.blocked ?? [];
  if (left.length > 0) return left.map(({ reason, count }) => `${reason} (${count} left out)`);
  return readError(output)?.checks?.map((check) => check.message) ?? [];
}

function countItems(items: { quantity: number }[]): string {
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return count === 1 ? "1 item" : `${count} items`;
}

function readError(output: Output): { message: string; checks?: Check[] } | null {
  if (!output.isError) return null;
  try {
    return JSON.parse(output.content?.[0]?.text ?? "").error;
  } catch {
    return null;
  }
}
