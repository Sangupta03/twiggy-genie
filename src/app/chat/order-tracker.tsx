"use client";

// Follows one order until it arrives. The server pushes every change to us
// (Server-Sent Events), so the page never has to ask.

import { Bike, ChefHat, CircleX, ClipboardCheck, House, ReceiptText, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import type { OrderState } from "@/core/order-state";
import type { Receipt } from "@/core/types";
import { SafetyReceipt } from "./safety-receipt";

type Order = {
  state: OrderState;
  minutesLeft: number;
  canCancel: boolean;
  restaurantName: string;
  total: number;
  receipt: Receipt;
};

const STEPS: { state: OrderState; label: string; Icon: LucideIcon }[] = [
  { state: "PLACED", label: "Placed", Icon: ReceiptText },
  { state: "ACCEPTED", label: "Accepted", Icon: ClipboardCheck },
  { state: "PREPARING", label: "Cooking", Icon: ChefHat },
  { state: "OUT_FOR_DELIVERY", label: "On the way", Icon: Bike },
  { state: "DELIVERED", label: "Delivered", Icon: House },
];

export function OrderTracker({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [problem, setProblem] = useState("");
  const finished = order?.state === "DELIVERED" || order?.state === "CANCELLED";

  useEffect(() => {
    if (finished) return; // nothing more will change, so hang up

    const line = new EventSource(`/api/orders/${orderId}/stream`);
    let failures = 0;
    line.onmessage = (event) => {
      failures = 0;
      setOrder(JSON.parse(event.data));
      setProblem("");
    };
    // The server ends each call after a while, and the browser calls back by
    // itself, So one interruption is normal, but several in a row are not
    line.onerror = () => {
      failures += 1;
      if (failures >= 3 || line.readyState === EventSource.CLOSED) {
        setProblem("We lost touch with your order. Reload the page to try again.");
      }
    };
    return () => line.close();
  }, [orderId, finished]);

  async function cancel() {
    const response = await fetch(`/api/orders/${orderId}/cancel`, { method: "POST" }).catch(() => null);
    if (response?.ok) setOrder((now) => now && { ...now, state: "CANCELLED", minutesLeft: 0, canCancel: false });
    else if (response?.status === 409) setProblem("It is too late to cancel. The kitchen has started cooking.");
    else setProblem("We could not cancel your order. Please try again.");
  }

  if (!order) return <p role="status" className="card min-h-60 p-5 text-muted">{problem || "Finding your order"}</p>;

  return (
    <section aria-label="Order tracking" className="card max-w-3xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand px-5 py-4 text-on-brand">
        <div>
          <h3 className="font-heading text-xl font-semibold" aria-live="polite">{headline(order)}</h3>
          <p className="text-sm text-on-brand-muted">{order.restaurantName}, ₹{order.total}</p>
        </div>
        {order.canCancel && (
          <button className="rounded-xl bg-brand-raised px-4 py-2 text-sm font-semibold hover:bg-chilli hover:text-on-leaf" onClick={cancel}>
            Cancel order
          </button>
        )}
      </div>

      {order.state === "CANCELLED" ? (
        <p className="flex items-center gap-3 px-5 py-6 text-chilli"><CircleX className="size-6" aria-hidden />Nothing will be delivered.</p>
      ) : (
        <Track state={order.state} />
      )}
      {problem && <p role="alert" className="mx-5 mb-4 rounded-xl bg-chilli-soft px-4 py-3 text-chilli">{problem}</p>}

      <details className="border-t border-line px-5 py-3">
        <summary className="cursor-pointer font-medium text-leaf">Safety Receipt for this order</summary>
        <div className="mx-auto max-w-sm py-3"><SafetyReceipt receipt={order.receipt} /></div>
      </details>
    </section>
  );
}

function Track({ state }: { state: OrderState }) {
  const current = STEPS.findIndex((step) => step.state === state);
  const progress = (current / (STEPS.length - 1)) * 100;

  return (
    <div className="px-5 py-6">
      <div className="relative">
        {/* The line runs from the middle of the first icon to the middle of the last. */}
        <div className="absolute inset-x-[10%] top-5 h-1.5 rounded-full bg-raised">
          <div className="h-full rounded-full bg-leaf transition-[width] duration-1000 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
        </div>
        <ol className="relative grid grid-cols-5">
          {STEPS.map(({ state: step, label, Icon }, i) => (
            <li key={step} aria-current={i === current ? "step" : undefined} className="flex flex-col items-center gap-2 text-center text-xs sm:text-sm">
              <span className={`grid size-11 place-items-center rounded-full ${colours(i, current)}`}>
                <Icon className="size-5" aria-hidden />
              </span>
              <span className={i === current ? "font-bold" : "text-muted"}>{label}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function colours(step: number, current: number): string {
  if (step === current) return "bg-turmeric text-[#17211b]";
  return step < current ? "bg-leaf text-on-leaf" : "bg-raised text-muted";
}

function headline({ state, minutesLeft }: Order): string {
  if (state === "CANCELLED") return "Order cancelled";
  if (state === "DELIVERED") return "Delivered. Enjoy your meal!";
  return minutesLeft === 1 ? "Arriving in 1 minute" : `Arriving in ${minutesLeft} minutes`;
}
