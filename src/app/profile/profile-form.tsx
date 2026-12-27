"use client";

import { MapPin } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CITIES } from "@/core/cities";
import { FieldError, FoodRulesFields, readFoodRules, SectionTitle } from "../food-rules-fields";

type Profile = {
  address: string;
  city: string;
  diet: string;
  allergens: string[];
  budget: number | null;
};

type FieldErrors = Partial<Record<keyof Profile, string[]>>;

export function ProfileForm({ profile }: { profile: Profile | null }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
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
          ...readFoodRules(form),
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
      <FoodRulesFields saved={profile} errors={errors} />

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
