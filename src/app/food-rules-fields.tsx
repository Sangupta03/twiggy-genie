// The diet and allergen part of a form. Used by the profile and by friends
// joining a Safe Table, so both ask exactly the same questions.

import { Bean, Egg, Leaf, Milk, Nut, Shell, ShieldBan, Sprout, Wheat, type LucideIcon } from "lucide-react";
import { ALLERGEN_LABELS, type Allergen } from "@/core/allergens";

const DIETS = [
  { value: "veg", name: "Veg", about: "No meat, fish or egg" },
  { value: "eggetarian", name: "Eggetarian", about: "Veg plus egg" },
  { value: "jain", name: "Jain", about: "Only dishes marked Jain-friendly" },
  { value: "nonveg", name: "Non-veg", about: "Anything" },
];

const ALLERGEN_ICONS: Record<Allergen, LucideIcon> = {
  peanut: Bean,
  tree_nut: Nut,
  dairy: Milk,
  egg: Egg,
  gluten: Wheat,
  soy: Sprout,
  shellfish: Shell,
};

type Props = {
  saved: { diet: string; allergens: string[] } | null;
  errors: { diet?: string[]; allergens?: string[] };
};

export function FoodRulesFields({ saved, errors }: Props) {
  // Allergens without a tick box, such as fish, go in the text box.
  const others = saved?.allergens.filter((name) => !(name in ALLERGEN_LABELS)) ?? [];

  return (
    <>
      <fieldset className="card p-5 sm:p-6">
        <legend className="sr-only">Diet</legend>
        <SectionTitle Icon={Leaf} colour="bg-leaf-soft text-leaf" title="Your diet" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {DIETS.map(({ value, name, about }) => (
            <label key={value} className="option">
              <input type="radio" className="size-4 accent-leaf" name="diet" value={value} defaultChecked={saved?.diet === value} required />
              <span>
                <span className="block font-semibold">{name}</span>
                <span className="block text-sm text-muted">{about}</span>
              </span>
            </label>
          ))}
        </div>
        <FieldError messages={errors.diet} />
      </fieldset>

      <fieldset className="card p-5 sm:p-6">
        <legend className="sr-only">Allergens to avoid</legend>
        <SectionTitle Icon={ShieldBan} colour="bg-chilli-soft text-chilli" title="Allergens to avoid" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(ALLERGEN_LABELS).map(([value, label]) => {
            const Icon = ALLERGEN_ICONS[value as Allergen];
            return (
              <label key={value} className="option flex-col text-center capitalize">
                <Icon className="size-7 text-muted" strokeWidth={1.6} aria-hidden />
                {label}
                <input type="checkbox" className="size-4 accent-leaf" name="allergens" value={value} defaultChecked={saved?.allergens.includes(value)} />
              </label>
            );
          })}
        </div>
        <label className="mt-5 block font-medium">
          Anything else? Separate with commas
          <input className="field font-normal" name="others" defaultValue={others.join(", ")} aria-describedby="others-help" />
        </label>
        <p id="others-help" className="mt-2 text-sm text-muted">
          Restaurants do not tell us about other allergens, such as fish. If you add one, we will
          block every dish, because we cannot check it.
        </p>
        <FieldError messages={errors.allergens} />
      </fieldset>
    </>
  );
}

// Reads the fields above out of a submitted form.
export function readFoodRules(form: FormData) {
  const typed = String(form.get("others")).split(",").map((name) => name.trim()).filter(Boolean);
  return { diet: form.get("diet"), allergens: [...form.getAll("allergens"), ...typed] };
}

export function SectionTitle({ Icon, colour, title }: { Icon: LucideIcon; colour: string; title: string }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-semibold">
      <span className={`grid size-10 place-items-center rounded-xl ${colour}`}><Icon className="size-5" aria-hidden /></span>
      {title}
    </h2>
  );
}

export function FieldError({ messages }: { messages?: string[] }) {
  if (!messages) return null;
  return <span role="alert" className="mt-1.5 block font-normal text-chilli">{messages[0]}</span>;
}
