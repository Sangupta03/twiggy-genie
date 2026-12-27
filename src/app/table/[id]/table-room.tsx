"use client";

// The table itself: who is here, the menu, and what everyone is having

import { Check, Link2, Plus, ShieldX, Trash2, TriangleAlert, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { DishArt } from "@/app/chat/dish-art";
import { OrderTracker } from "@/app/chat/order-tracker";
import { SafetyReceipt } from "@/app/chat/safety-receipt";
import { describeProfile } from "@/app/describe-profile";
import type { SafeTable } from "@/services/table";
import { Checkout } from "./checkout";

const ASK_EVERY = 4000; // milliseconds, so friends see each other's changes
const COLOURS = ["#f2b705", "#ff9d85", "#8fcdf0", "#7fdc9f", "#d3b4f5", "#f7a8c4"];

export function TableRoom({ me, firstView }: { me: string; firstView: SafeTable }) {
  const [table, setTable] = useState(firstView);
  const [problem, setProblem] = useState("");
  const [onlyShared, setOnlyShared] = useState(false);
  const [copied, setCopied] = useState(false);
  const address = `/api/tables/${table.id}`;

  const refresh = useCallback(async () => {
    const response = await fetch(address).catch(() => null);
    if (response?.ok) setTable((await response.json()).table);
  }, [address]);

  useEffect(() => {
    const timer = setInterval(refresh, ASK_EVERY);
    return () => clearInterval(timer);
  }, [refresh]);

  async function change(method: "POST" | "DELETE", body: object) {
    setProblem("");
    const response = await fetch(`${address}/items`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (!response?.ok) {
      const error = (await response?.json().catch(() => null))?.error;
      setProblem(error?.checks?.[0]?.message ?? error?.message ?? "That did not work. Please try again.");
    }
    await refresh();
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href).catch(() => {});
    setCopied(true);
  }

  const iAmHost = table.guests.find((guest) => guest.id === me)?.isHost;
  const nameOf = (id: string) => table.guests.find((guest) => guest.id === id)?.name ?? "";
  const colourOf = (id: string) => COLOURS[table.guests.findIndex((guest) => guest.id === id) % COLOURS.length];
  const fitsEveryone = (dish: SafeTable["menu"][number]) => dish.canEat.length === table.guests.length;
  const menu = table.menu.filter((dish) => (onlyShared ? fitsEveryone(dish) : dish.canEat.includes(me)));

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-brand p-5 text-on-brand sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">Your table at {table.restaurant.name}</h1>
          {!table.closed && <button className="inline-flex items-center gap-2 rounded-xl bg-turmeric px-5 py-3 font-semibold text-[#17211b] hover:brightness-110" onClick={copyLink}>
            {copied ? <Check className="size-5" aria-hidden /> : <Link2 className="size-5" aria-hidden />}
            {copied ? "Link copied" : "Copy invite link"}
          </button>}
        </div>
        <ul className="mt-6 flex flex-wrap gap-3">
          {table.guests.map((guest) => (
            <li key={guest.id} className="flex items-center gap-3 rounded-2xl bg-brand-raised py-2.5 pr-4 pl-2.5">
              <Face name={guest.name} colour={colourOf(guest.id)} />
              <span>
                <span className="block font-semibold">{guest.name}{guest.id === me && " (you)"}</span>
                <span className="block text-sm text-on-brand-muted">
                  {describeProfile({ ...guest, budget: null, city: "" }).map((rule) => rule.label).filter(Boolean).join(", ")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {table.closed && iAmHost && table.orderId && <OrderTracker orderId={table.orderId} />}
      {table.closed && !iAmHost && <p className="rounded-xl bg-leaf-soft px-5 py-4 text-lg font-semibold text-leaf">Ordered! Your host can see when it arrives.</p>}
      {problem && <p role="alert" className="rounded-xl bg-chilli-soft px-4 py-3 font-medium text-chilli">{problem}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold">Menu</h2>
            <div className="flex rounded-xl border border-line bg-surface p-1" role="group" aria-label="Which dishes to show">
              <Tab active={!onlyShared} onClick={() => setOnlyShared(false)}>For me</Tab>
              <Tab active={onlyShared} onClick={() => setOnlyShared(true)}><Users className="size-4" aria-hidden />Fits everyone</Tab>
            </div>
          </div>
          {menu.length === 0 && <p className="mt-6 text-muted">No dish here fits. Try the other list.</p>}
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {menu.map((dish) => (
              <li key={dish.id} className="card flex gap-3 p-3">
                <DishArt name={dish.name} className="size-20 shrink-0 rounded-xl" />
                <div className="flex min-w-0 grow flex-col">
                  <h3 className="leading-snug font-semibold">{dish.name}</h3>
                  <p className="mt-1 flex items-center justify-between">
                    <span className="font-bold">₹{dish.price}</span>
                    <span className="flex -space-x-1.5">
                      <span className="sr-only">Fits {dish.canEat.map(nameOf).join(", ")}</span>
                      {dish.canEat.map((id) => <Face key={id} name={nameOf(id)} colour={colourOf(id)} small />)}
                    </span>
                  </p>
                  {!table.closed && (
                    <div className="mt-auto flex gap-2 pt-2 text-sm">
                      {dish.canEat.includes(me) && <SmallButton onClick={() => change("POST", { dishId: dish.id, shared: false })}>For me</SmallButton>}
                      {fitsEveryone(dish) && <SmallButton onClick={() => change("POST", { dishId: dish.id, shared: true })}>Share</SmallButton>}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="space-y-5">
          <div className="card p-4">
            <h2 className="text-xl font-semibold">On the table</h2>
            {table.items.length === 0 && <p className="mt-2 text-muted">Nothing yet. Add the first dish.</p>}
            <ul className="mt-3 divide-y divide-line">
              {table.items.map((item) => {
                const blocked = item.checks.filter((check) => check.status === "block");
                return (
                  <li key={item.id} className="py-3">
                    <div className="flex items-start gap-3">
                      <span className="grow">
                        <span className="block leading-snug font-medium">{item.quantity} x {item.name}</span>
                        <span className="text-sm text-muted">{item.shared ? "For everyone" : `For ${nameOf(item.addedBy)}`}</span>
                      </span>
                      <span className="font-semibold">₹{item.price * item.quantity}</span>
                      {!table.closed && (iAmHost || item.addedBy === me) && (
                        <button className="rounded-lg p-1.5 text-muted hover:bg-chilli-soft hover:text-chilli" onClick={() => change("DELETE", { itemId: item.id })} aria-label={`Remove ${item.name}`}>
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      )}
                    </div>
                    {blocked.map((check) => (
                      <p key={check.message} className="mt-2 flex items-center gap-2 rounded-lg bg-chilli-soft px-3 py-1.5 text-sm font-medium text-chilli"><ShieldX className="size-4 shrink-0" aria-hidden />{check.message}</p>
                    ))}
                    {item.warnings.map((warning) => (
                      <p key={warning} className="mt-2 flex items-center gap-2 rounded-lg bg-turmeric-soft px-3 py-1.5 text-sm"><TriangleAlert className="size-4 shrink-0" aria-hidden />{warning}</p>
                    ))}
                  </li>
                );
              })}
            </ul>
            <p className="flex justify-between border-t border-line pt-3 text-lg font-bold"><span>Total</span><span>₹{table.total}</span></p>
          </div>
          {iAmHost && !table.closed && table.items.length > 0 && (
            <Checkout tableId={table.id} blocked={table.status === "blocked"} onOrdered={refresh} />
          )}
          {table.items.length > 0 && (
            <SafetyReceipt receipt={{ dishes: table.items.map((item) => ({ dishId: item.id, name: item.name, checks: item.checks })), order: table.orderChecks }} />
          )}
        </aside>
      </div>
    </div>
  );
}

function Face({ name, colour, small = false }: { name: string; colour: string; small?: boolean }) {
  return (
    <span title={name} aria-hidden style={{ background: colour }} className={`grid shrink-0 place-items-center rounded-full font-bold text-[#17211b] ${small ? "size-6 border-2 border-surface text-[0.65rem]" : "size-10"}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button aria-pressed={active} onClick={onClick} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-muted aria-pressed:bg-leaf aria-pressed:text-on-leaf">
      {children}
    </button>
  );
}

function SmallButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1 rounded-lg bg-leaf-soft px-3 py-1.5 font-semibold text-leaf hover:bg-leaf hover:text-on-leaf">
      <Plus className="size-4" aria-hidden />{children}
    </button>
  );
}
