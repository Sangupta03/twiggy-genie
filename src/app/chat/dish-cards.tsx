// The dishes Genie found, as cards. Every dish here already passed the checks.

import { Clock, Flame, Plus, Star } from "lucide-react";
import { DishArt } from "./dish-art";
import type { Output } from "./tool-output";

const MAX_CARDS = 6;

type Props = {
  restaurants: NonNullable<NonNullable<Output["structuredContent"]>["restaurants"]>;
  disabled: boolean;
  onPick: (order: string) => void;
};

export function DishCards({ restaurants, disabled, onPick }: Props) {
  const found = restaurants
    .flatMap((restaurant) => restaurant.dishes.map((dish) => ({ dish, restaurant })))
    .slice(0, MAX_CARDS);

  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {found.map(({ dish, restaurant }) => (
        <li key={dish.id} className="card flex gap-3 p-3 sm:flex-col">
          <DishArt name={dish.name} className="size-24 shrink-0 rounded-xl sm:h-28 sm:w-full" />
          <div className="flex min-w-0 grow flex-col">
            <h3 className="leading-snug font-semibold">{dish.name}</h3>
            <p className="text-sm text-muted">{restaurant.name}</p>
            <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
              <span className="flex items-center gap-1"><Star className="size-3.5 fill-turmeric text-turmeric" aria-hidden />{dish.rating}<span className="sr-only"> stars</span></span>
              {dish.eta_minutes !== null && <span className="flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{dish.eta_minutes} min</span>}
              <span className="flex items-center gap-1"><Flame className="size-3.5 text-chilli" aria-hidden />Spice {dish.spice_level}/5</span>
            </p>
            <div className="mt-auto flex items-center justify-between pt-3">
              <span className="text-lg font-bold">₹{dish.price}</span>
              <button
                className="flex items-center gap-1 rounded-lg bg-leaf-soft px-3 py-1.5 font-semibold text-leaf transition-colors hover:bg-leaf hover:text-on-leaf disabled:opacity-60"
                disabled={disabled}
                onClick={() => onPick(`Add one ${dish.name} from ${restaurant.name}`)}
                aria-label={`Add ${dish.name}`}
              >
                <Plus className="size-4" aria-hidden />Add
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
