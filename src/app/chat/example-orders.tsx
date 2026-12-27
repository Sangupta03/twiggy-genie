// Shown while the chat is empty: order tickets hanging from a kitchen rail, and
// kinds of food to tap. Tapping either sends a message to Genie.

import type { Meal } from "@/core/meal-time";
import { DishArt } from "./dish-art";

// Three ideas for each time of day.
const EXAMPLES: Record<Meal, { title: string; order: string }[]> = {
  breakfast: [
    { title: "Light start", order: "Idli sambar for breakfast" },
    { title: "Crispy", order: "One masala dosa, not too spicy" },
    { title: "In a hurry", order: "The quickest breakfast under ₹250" },
  ],
  lunch: [
    { title: "Feeling spicy", order: "Something spicy under ₹300" },
    { title: "Quick lunch", order: "A light lunch in 35 minutes" },
    { title: "For two", order: "Masala dosa for two" },
  ],
  snacks: [
    { title: "Chaat time", order: "Pani puri for two" },
    { title: "With chai", order: "Something crispy under ₹200" },
    { title: "Sweet tooth", order: "Gulab jamun under ₹200" },
  ],
  dinner: [
    { title: "Comfort food", order: "A filling dinner under ₹400" },
    { title: "Biryani night", order: "Biryani for two" },
    { title: "Easy on me", order: "A mild dinner, nothing spicy" },
  ],
  "late night": [
    { title: "Midnight craving", order: "The quickest thing under ₹300" },
    { title: "Something sweet", order: "A dessert under ₹200" },
    { title: "Keep it light", order: "Something light and mild" },
  ],
};

const KINDS = ["Dosa", "Biryani", "Paneer", "Noodles", "Chaat", "Desserts"];

type Props = { userName: string; meal: Meal; onPick: (order: string) => void };

export function ExampleOrders({ userName, meal, onPick }: Props) {
  return (
    <div className="space-y-8 py-5">
      <div className="rounded-3xl bg-brand px-5 pt-7 pb-8 text-on-brand sm:px-8">
        <h1 className="text-3xl font-bold text-balance sm:text-4xl">What are you hungry for, {userName}?</h1>
        <p className="mt-2 text-on-brand-muted">Tell Genie in your own words, or tap a ticket.</p>

        <div className="mt-7 h-2.5 rounded-full bg-turmeric" aria-hidden />
        <ul className="grid gap-3 px-3 sm:grid-cols-3">
          {EXAMPLES[meal].map(({ title, order }) => (
            <li key={title}>
              <button
                className="receipt flex h-full w-full flex-col px-4 pt-4 pb-7 text-left font-mono transition-transform hover:translate-y-1"
                onClick={() => onPick(order)}
              >
                <span className="w-full border-b border-dashed border-paper-ink/40 pb-2 text-sm font-semibold text-paper-pass">{title}</span>
                <span className="mt-2.5">{order}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="text-xl font-semibold">Or start with a craving</h2>
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {KINDS.map((kind) => (
            <li key={kind}>
              <button className="group w-full text-center font-medium" onClick={() => onPick(`Show me some ${kind.toLowerCase()}`)}>
                <DishArt name={kind} className="mb-2 aspect-square w-full rounded-2xl transition-transform group-hover:-translate-y-1" />
                {kind}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
