"use client";

// The live cart. It asks our server for the real cart, not Genie, so it is
// right even if Genie says something wrong.

import { useEffect, useState } from "react";
import type { Check } from "@/core/types";
import { CartSheet } from "./cart-sheet";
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
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let outdated = false;

    async function load() {
      try {
        const response = await fetch("/api/cart");
        if (!response.ok) throw new Error();
        const body = await response.json();
        if (outdated) return; // a newer request is already on its way
        setCart(body.cart);
        setStatus("ready");
      } catch {
        if (!outdated) setStatus("error");
      }
    }

    load();
    return () => {
      outdated = true;
    };
  }, [changes]);

  const contents = (
    <div className="space-y-4">
      <div className="rounded-md bg-surface p-4">
        <h2 className="text-lg font-semibold">Your cart</h2>
        {status === "loading" && <p className="mt-2">Loading your cart</p>}
        {status === "error" && <p role="alert" className="mt-2 text-chilli">We could not load your cart.</p>}
        {status === "ready" && (cart ? <CartContents cart={cart} /> : <p className="mt-2">Nothing here yet. Ask Genie for something.</p>)}
      </div>
      {cart && <SafetyReceipt receipt={{ dishes: cart.items, order: cart.orderChecks }} />}
    </div>
  );

  // Large screens show the cart beside the chat. Phones show a bar that opens it.
  return (
    <aside>
      <div className="hidden lg:block">{contents}</div>
      {cart && (
        <CartSheet itemCount={cart.items.reduce((sum, item) => sum + item.quantity, 0)} total={cart.total}>
          {contents}
        </CartSheet>
      )}
    </aside>
  );
}

function CartContents({ cart }: { cart: Cart }) {
  return (
    <>
      <p className="mt-1">
        {cart.restaurant.name}
        {cart.etaMinutes !== null && `, about ${cart.etaMinutes} minutes`}
      </p>
      <ul className="mt-4 space-y-2">
        {cart.items.map((item) => (
          <li key={item.dishId} className="flex justify-between gap-4">
            <span>{item.quantity} x {item.name}</span>
            <span>₹{item.price * item.quantity}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex justify-between border-t border-ink/20 pt-2 font-semibold">
        <span>Total</span>
        <span>₹{cart.total}</span>
      </p>
    </>
  );
}
