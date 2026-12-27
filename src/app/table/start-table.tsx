"use client";

import { ChevronRight, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DishArt } from "../chat/dish-art";

type Props = {
  restaurants: { id: string; name: string; cuisine: string; rating: number; dishes: { name: string }[] }[];
  openTables: { id: string; restaurantName: string }[];
};

export function StartTable({ restaurants, openTables }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function start(restaurantId: string) {
    setBusy(true);
    setProblem("");
    try {
      const response = await fetch("/api/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId }),
      });
      if (!response.ok) throw new Error();
      router.push(`/table/${(await response.json()).id}`);
    } catch {
      setProblem("We could not start your table. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-10">
      {openTables.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Your open tables</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {openTables.map((table) => (
              <li key={table.id}>
                <Link href={`/table/${table.id}`} className="flex items-center justify-between rounded-2xl bg-brand px-5 py-4 font-semibold text-on-brand hover:bg-brand-raised">
                  {table.restaurantName}
                  <ChevronRight className="size-5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="text-xl font-semibold">Start a new table at</h2>
        {problem && <p role="alert" className="mt-4 rounded-xl bg-chilli-soft px-4 py-3 text-chilli">{problem}</p>}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {restaurants.map((restaurant) => (
            <li key={restaurant.id}>
              <button className="card flex w-full items-center gap-4 p-3 text-left transition-colors hover:border-leaf disabled:opacity-60" disabled={busy} onClick={() => start(restaurant.id)}>
                <DishArt name={restaurant.dishes[0]?.name ?? ""} className="size-16 shrink-0 rounded-xl" />
                <span className="grow">
                  <span className="block font-semibold">{restaurant.name}</span>
                  <span className="block text-sm text-muted">{restaurant.cuisine}</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-medium"><Star className="size-4 fill-turmeric text-turmeric" aria-hidden />{restaurant.rating}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
