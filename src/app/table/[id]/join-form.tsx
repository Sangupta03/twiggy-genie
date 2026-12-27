"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FieldError, FoodRulesFields, readFoodRules } from "@/app/food-rules-fields";

type Props = { tableId: string; restaurantName: string; names: string[]; closed: boolean };
type Errors = { name?: string[]; diet?: string[]; allergens?: string[] };

export function JoinForm({ tableId, restaurantName, names, closed }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    setErrors({});
    try {
      const response = await fetch(`/api/tables/${tableId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.get("name"), ...readFoodRules(form) }),
      });
      if (response.ok) return router.refresh(); // the page now knows who you are
      const { error } = await response.json();
      setMessage(error.message);
      setErrors(error.fields ?? {});
    } catch {
      setMessage("We could not reach the table. Please try again.");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold text-balance sm:text-4xl">Join the table at {restaurantName}</h1>
      <p className="mt-2 text-muted">Already here: {names.join(", ")}</p>
      {closed ? (
        <p className="card mt-8 p-6">This table has already ordered. Ask your host to start a new one.</p>
      ) : (
        <form method="post" onSubmit={join} className="mt-8 space-y-6">
          <label className="card block p-5 font-medium sm:p-6">
            Your name
            <input className="field font-normal" name="name" maxLength={30} autoComplete="given-name" required />
            <FieldError messages={errors.name} />
          </label>
          <FoodRulesFields saved={null} errors={errors} />
          <p className="rounded-xl bg-turmeric-soft px-4 py-3">Everyone at this table will see your name, diet and allergens, so they can share food with you.</p>
          {message && <p role="alert" className="rounded-xl bg-chilli-soft px-4 py-3 text-chilli">{message}</p>}
          <button className="button w-full" disabled={busy}>{busy ? "Joining" : "Join the table"}</button>
        </form>
      )}
    </div>
  );
}
