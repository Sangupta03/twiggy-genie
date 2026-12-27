// The frame for signed-out pages: food and a sample receipt on one side, and
// the page's own content on the other.

import Link from "next/link";
import type { ReactNode } from "react";
import type { Receipt } from "@/core/types";
import { Brand } from "./brand";
import { DishArt } from "./chat/dish-art";
import { SafetyReceipt } from "./chat/safety-receipt";
import { ThemeToggle } from "./theme-toggle";

const FOOD = ["Dosa", "Biryani", "Paneer", "Salad", "Noodles", "Chaat", "Idli", "Sweet", "Prawn"];

const EXAMPLE: Receipt = {
  dishes: [
    {
      dishId: "example-1",
      name: "Idli Sambar",
      checks: [
        { rule: "diet", status: "pass", message: "Marked veg" },
        { rule: "allergen", status: "pass", message: "No peanuts listed" },
      ],
    },
    {
      dishId: "example-2",
      name: "Lemon Rice",
      checks: [{ rule: "allergen", status: "block", message: "Lists peanuts, which you avoid" }],
    },
  ],
  order: [{ rule: "open", status: "pass", message: "Restaurant is open" }],
};

export function FrontDoor({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link href="/"><Brand /></Link>
          <ThemeToggle className="rounded-xl p-2.5 text-muted hover:bg-raised" />
        </div>
        <div className="grid grow place-items-center py-10">{children}</div>
      </div>

      <div className="relative hidden place-items-center overflow-hidden bg-brand lg:grid">
        <div className="absolute inset-0 grid grid-cols-3 content-center gap-5 p-5" aria-hidden>
          {FOOD.map((name) => <DishArt key={name} name={name} className="aspect-square w-full rounded-3xl" />)}
        </div>
        <figure className="relative w-80 rotate-2">
          <SafetyReceipt receipt={EXAMPLE} />
          <figcaption className="sr-only">An example receipt for someone who avoids peanuts</figcaption>
        </figure>
      </div>
    </main>
  );
}
