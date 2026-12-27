"use client";

// The host's buttons: review, yes, and a second yes when the order is large.

import { Check } from "lucide-react";
import { useState } from "react";

type Review = {
  confirmationId: string;
  cart: { total: number; address: string; city: string; etaMinutes: number };
};

type Props = {
  tableId: string;
  blocked: boolean;
  onOrdered: () => void;
};

export function Checkout({ tableId, blocked, onOrdered }: Props) {
  const [review, setReview] = useState<Review | null>(null);
  const [reasons, setReasons] = useState<string[]>([]); // why a second yes is needed
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(path: "preview" | "order", body: object) {
    setBusy(true);
    setProblem("");
    try {
      const response = await fetch(`/api/tables/${tableId}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const answer = await response.json();
      if (response.ok) return answer;
      setReview(null); // whatever was agreed is no longer valid
      setProblem(answer.error.message);
    } catch {
      setProblem("We could not reach the kitchen. Please try again.");
    } finally {
      setBusy(false);
    }
    return null;
  }

  async function startReview() {
    setReasons([]);
    const answer = await send("preview", {});
    if (answer) setReview(answer);
  }

  async function sayYes() {
    const answer = await send("order", { confirmationId: review?.confirmationId, secondYes: reasons.length > 0 });
    if (answer?.status === "needs_reconfirmation") setReasons(answer.reasons);
    if (answer?.status === "placed") onOrdered();
  }

  return (
    <div className="space-y-3">
      {problem && <p role="alert" className="rounded-xl bg-chilli-soft px-4 py-3 text-chilli">{problem}</p>}
      {blocked && <p className="rounded-xl bg-chilli-soft px-4 py-3 text-chilli">Remove the blocked dish before you order.</p>}

      {!review ? (
        <button className="button w-full" disabled={busy || blocked} onClick={startReview}>Review the order</button>
      ) : (
        <div className="card space-y-3 p-4">
          <p>
            <strong>₹{review.cart.total}</strong>, arriving in about {review.cart.etaMinutes} minutes at {review.cart.address}, {review.cart.city}.
          </p>
          {reasons.map((reason) => <p key={reason} className="rounded-lg bg-turmeric-soft px-3 py-2">{reason}</p>)}
          <button className="button w-full" disabled={busy} onClick={sayYes}>
            <Check className="size-5" aria-hidden />
            {reasons.length > 0 ? "Yes, I am sure" : "Yes, order for everyone"}
          </button>
          <button className="button-quiet w-full" disabled={busy} onClick={() => setReview(null)}>Not yet</button>
        </div>
      )}
    </div>
  );
}
