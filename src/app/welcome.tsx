// The first thing a new visitor sees.

import { BadgeCheck, MessageCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { FrontDoor } from "./front-door";
import { TryDemo } from "./try-demo";

const POINTS = [
  { Icon: MessageCircle, colour: "bg-leaf-soft text-leaf", text: "Ask for food in your own words" },
  { Icon: ShieldCheck, colour: "bg-chilli-soft text-chilli", text: "Dishes that break your diet or list your allergens are blocked" },
  { Icon: BadgeCheck, colour: "bg-turmeric-soft text-ink", text: "Every order comes with its Safety Receipt" },
];

export function Welcome() {
  return (
    <FrontDoor>
      <div className="max-w-lg">
        <h1 className="text-5xl font-bold text-balance sm:text-6xl">Order dinner. See every check.</h1>
        <ul className="mt-8 space-y-4 text-lg">
          {POINTS.map(({ Icon, colour, text }) => (
            <li key={text} className="flex items-center gap-4">
              <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${colour}`}><Icon className="size-5" aria-hidden /></span>
              {text}
            </li>
          ))}
        </ul>
        <div className="mt-10"><TryDemo /></div>
        <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-6">
          <Link className="button-quiet" href="/sign-up">Create account</Link>
          <Link className="button-quiet" href="/sign-in">Sign in</Link>
        </div>
      </div>
    </FrontDoor>
  );
}
