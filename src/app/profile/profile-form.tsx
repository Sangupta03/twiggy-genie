"use client";

import { Bean, Egg, Leaf, MapPin, Milk, Nut, Shell, ShieldBan, Sprout, Wheat, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ALLERGEN_LABELS, type Allergen } from "@/core/allergens";
import { CITIES } from "@/core/cities";

type Profile = {
  address: string;
  city: string;
  diet: string;
  allergens: string[];
  budget: number | null;
};

type FieldErrors = Partial<Record<keyof Profile, string[]>>;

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

export function ProfileForm({ profile }: { profile: Profile | null }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  // Allergens without a tick box, such as fish, go in the text box.
  const others = profile?.allergens.filter((name) => !(name in ALLERGEN_LABELS)) ?? [];

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const typed = String(form.get("others")).split(",").map((name) => name.trim()).filter(Boolean);
    const budget = String(form.get("budget"));

    setStatus("saving");
    setMessage("");
    setErrors({});
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: form.get("address"),
          city: form.get("city"),
          diet: form.get("diet"),
          allergens: [...form.getAll("allergens"), ...typed],
          budget: budget === "" ? null : Number(budget),
        }),
      });
      if (response.ok) {
        setStatus("saved");
        router.refresh(); // so the side menu shows the new rules
        return;
      }
      const { error } = await response.json();
      setMessage(error.message);
      setErrors(error.fields ?? {});
    } catch {
      setMessage("We could not save your profile. Please try again.");
    }
    setStatus("idle");
  }

  return (
    <form method="post" onSubmit={save} onChange={() => setStatus("idle")} className="mt-8 space-y-6">
      <fieldset className="card p-5 sm:p-6">
        <legend className="sr-only">Diet</legend>
        <SectionTitle Icon={Leaf} colour="bg-leaf-soft text-leaf" title="Your diet" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {DIETS.map(({ value, name, about }) => (
            <label key={value} className="option">
              <input type="radio" className="size-4 accent-leaf" name="diet" value={value} defaultChecked={profile?.diet === value} required />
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
                <input type="checkbox" className="size-4 accent-leaf" name="allergens" value={value} defaultChecked={profile?.allergens.includes(value)} />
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

      <div className="card space-y-5 p-5 sm:p-6">
        <SectionTitle Icon={MapPin} colour="bg-turmeric-soft text-ink" title="Delivery and budget" />
        <label className="block font-medium">
          Address
          <input className="field font-normal" name="address" autoComplete="street-address" defaultValue={profile?.address} required />
          <FieldError messages={errors.address} />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block font-medium">
            City
            <select className="field font-normal" name="city" defaultValue={profile?.city ?? ""} required>
              <option value="" disabled>Choose a city</option>
              {CITIES.map((city) => <option key={city}>{city}</option>)}
            </select>
            <FieldError messages={errors.city} />
          </label>
          <label className="block font-medium">
            Budget for one order, in ₹ <span className="font-normal text-muted">(optional)</span>
            <input className="field font-normal" name="budget" type="number" min="1" step="1" defaultValue={profile?.budget ?? ""} />
            <FieldError messages={errors.budget} />
          </label>
        </div>
      </div>

      {message && <p role="alert" className="rounded-xl bg-chilli-soft px-4 py-3 text-chilli">{message}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button className="button" disabled={status === "saving"}>
          {status === "saving" ? "Saving" : "Save profile"}
        </button>
        <p role="status" className="font-medium text-leaf">{status === "saved" && "Profile saved"}</p>
        {status === "saved" && <Link className="button-quiet" href="/">Order food</Link>}
      </div>
    </form>
  );
}

function SectionTitle({ Icon, colour, title }: { Icon: LucideIcon; colour: string; title: string }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-semibold">
      <span className={`grid size-10 place-items-center rounded-xl ${colour}`}><Icon className="size-5" aria-hidden /></span>
      {title}
    </h2>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages) return null;
  return <span role="alert" className="mt-1.5 block font-normal text-chilli">{messages[0]}</span>;
}
