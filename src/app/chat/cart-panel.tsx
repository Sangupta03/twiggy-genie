"use client";

// The live cart. It asks our server for the real cart, not Genie, so it is
// right even if Genie says something wrong.

import { Clock, Minus, Plus, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import type { Check } from "@/core/types";
import { CartSheet } from "./cart-sheet";
import { DishArt } from "./dish-art";
import { SafetyReceipt } from "./safety-receipt";

type Cart = {
  restaurant: { name: string };
  items: { dishId: string; name: string; price: number; quantity: number; checks: Check[] }[];
  total: number;
  etaMinutes: number | null;
  orderChecks: Check[];
};

// "changes" is any number that goes up when the cart may have changed.
export function CartPanel({ changes }: { changes: number }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "saving">("loading");
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let outdated = false;

    async function load() {
      try {
        const response = await fetch("/api/cart");
        if (!response.ok) throw new Error();
        const body = await response.json();
        if (outdated) return; // a newer request is already on its way
        setCart(body.cart);
        setProblem("");
      } catch {
        if (!outdated) setProblem("We could not load your cart.");
      }
      if (!outdated) setStatus("ready");
    }

    load();
    return () => {
      outdated = true;
    };
  }, [changes]);

  // The plus and minus buttons. The server checks the rules again each time.
  async function changeQuantity(dishId: string, quantity: number) {
    setStatus("saving");
    setProblem("");
    try {
      const response = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dishId, quantity }),
      });
      const body = await response.json();
      if (response.ok) setCart(body.cart);
      else setProblem(body.error.message);
    } catch {
      setProblem("We could not change your cart. Please try again.");
    }
    setStatus("ready");
  }

  const contents = (
    <div className="space-y-5">
      <h2 className="flex items-center gap-2 text-xl font-semibold"><ShoppingBag className="size-5 text-leaf" aria-hidden />Your cart</h2>
      {problem && <p role="alert" className="rounded-xl bg-chilli-soft px-4 py-3 text-chilli">{problem}</p>}
      {status === "loading" && <p className="text-muted">Loading your cart</p>}
      {status !== "loading" && !cart && !problem && <EmptyCart />}
      {cart && (
        <>
          <CartContents cart={cart} busy={status === "saving"} onChange={changeQuantity} />
          <SafetyReceipt receipt={{ dishes: cart.items, order: cart.orderChecks }} />
        </>
      )}
    </div>
  );

  // Large screens show the cart beside the chat. Phones show a bar that opens it.
  return (
    <aside className="min-h-0 lg:overflow-y-auto lg:border-l lg:border-line lg:bg-raised lg:p-5">
      <div className="hidden lg:block">{contents}</div>
      {cart && (
        <CartSheet itemCount={cart.items.reduce((sum, item) => sum + item.quantity, 0)} total={cart.total}>
          {contents}
        </CartSheet>
      )}
    </aside>
  );
}

function EmptyCart() {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line px-6 py-10 text-center">
      <ShoppingBag className="mx-auto size-10 text-muted" strokeWidth={1.5} aria-hidden />
      <p className="mt-3 font-semibold">Nothing here yet</p>
      <p className="mt-1 text-sm text-muted">Your dishes and their Safety Receipt will appear here.</p>
    </div>
  );
}

type ContentsProps = { cart: Cart; busy: boolean; onChange: (dishId: string, quantity: number) => void };

function CartContents({ cart, busy, onChange }: ContentsProps) {
  const button = "grid size-8 place-items-center rounded-lg text-leaf hover:bg-leaf-soft disabled:opacity-50";
  return (
    <div className="card p-4">
      <p className="font-semibold">{cart.restaurant.name}</p>
      {cart.etaMinutes !== null && (
        <p className="flex items-center gap-1.5 text-sm text-muted"><Clock className="size-3.5" aria-hidden />About {cart.etaMinutes} minutes</p>
      )}
      <ul className="mt-4 space-y-4">
        {cart.items.map((item) => (
          <li key={item.dishId} className="flex gap-3">
            <DishArt name={item.name} className="size-14 shrink-0 rounded-xl" />
            <div className="min-w-0 grow">
              <p className="leading-snug font-medium">{item.name}</p>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="flex items-center rounded-lg border border-line">
                  <button className={button} disabled={busy} onClick={() => onChange(item.dishId, item.quantity - 1)} aria-label={`One less ${item.name}`}><Minus className="size-4" aria-hidden /></button>
                  <span className="min-w-6 text-center font-semibold">{item.quantity}</span>
                  <button className={button} disabled={busy} onClick={() => onChange(item.dishId, item.quantity + 1)} aria-label={`One more ${item.name}`}><Plus className="size-4" aria-hidden /></button>
                </span>
                <span className="font-semibold">₹{item.price * item.quantity}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex justify-between border-t border-line pt-3 text-lg font-bold">
        <span>Total</span>
        <span>₹{cart.total}</span>
      </p>
    </div>
  );
}
