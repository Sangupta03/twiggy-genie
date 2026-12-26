"use client";

import { useState, type FormEvent } from "react";
import { ALLERGEN_LABELS } from "@/core/allergens";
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
  ["veg", "Veg: no meat, fish or egg"],
  ["eggetarian", "Eggetarian: veg plus egg"],
  ["jain", "Jain: only dishes marked Jain-friendly"],
  ["nonveg", "Non-veg: anything"],
];

export function ProfileForm({ profile }: { profile: Profile | null }) {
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
    <form method="post" onSubmit={save} onChange={() => setStatus("idle")} className="mt-6 space-y-6">
      <label className="block">
        Delivery address
        <input className="field" name="address" autoComplete="street-address" defaultValue={profile?.address} required />
        <FieldError messages={errors.address} />
      </label>

      <label className="block">
        City
        <select className="field" name="city" defaultValue={profile?.city ?? ""} required>
          <option value="" disabled>Choose a city</option>
          {CITIES.map((city) => <option key={city}>{city}</option>)}
        </select>
        <FieldError messages={errors.city} />
      </label>

      <fieldset>
        <legend>Diet</legend>
        {DIETS.map(([value, label]) => (
          <label key={value} className="flex items-center gap-2 py-1">
            <input type="radio" name="diet" value={value} defaultChecked={profile?.diet === value} required />
            {label}
          </label>
        ))}
        <FieldError messages={errors.diet} />
      </fieldset>

      <fieldset>
        <legend>Allergens to avoid</legend>
        <div className="grid grid-cols-2">
          {Object.entries(ALLERGEN_LABELS).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 py-1">
              <input type="checkbox" name="allergens" value={value} defaultChecked={profile?.allergens.includes(value)} />
              {label}
            </label>
          ))}
        </div>
        <label className="mt-2 block">
          Anything else? Separate with commas
          <input className="field" name="others" defaultValue={others.join(", ")} aria-describedby="others-help" />
        </label>
        <p id="others-help" className="mt-1 text-sm">
          Restaurants do not tell us about other allergens, such as fish. If you add one, we will
          block every dish, because we cannot check it.
        </p>
        <FieldError messages={errors.allergens} />
      </fieldset>

      <label className="block">
        Budget for one order, in rupees (optional)
        <input className="field" name="budget" type="number" min="1" step="1" defaultValue={profile?.budget ?? ""} />
        <FieldError messages={errors.budget} />
      </label>

      {message && <p role="alert" className="text-chilli">{message}</p>}
      <button className="button" disabled={status === "saving"}>
        {status === "saving" ? "Saving" : "Save profile"}
      </button>
      <p role="status">{status === "saved" && "Profile saved"}</p>
    </form>
  );
}

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages) return null;
  return <span role="alert" className="mt-1 block text-chilli">{messages[0]}</span>;
}
