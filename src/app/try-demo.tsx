"use client";

// One click gives each visitor their own demo account, already filled in. A
// single shared login would mix everybody's carts and orders.

import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/auth/client";

const DEMO_PROFILE = {
  address: "12 MG Road",
  city: "Bengaluru",
  diet: "veg",
  allergens: ["peanut"],
  budget: 1000,
};

export function TryDemo() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function start() {
    setBusy(true);
    setProblem("");
    try {
      const { error } = await authClient.signUp.email({
        name: "Demo",
        email: `demo-${crypto.randomUUID()}@example.invalid`,
        password: crypto.randomUUID(), // nobody needs to know it
      });
      if (error) throw new Error();
      const saved = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(DEMO_PROFILE),
      });
      if (!saved.ok) throw new Error();
      router.refresh(); // the same page now shows the chat
    } catch {
      setProblem("The demo could not start. Please try again, or create an account.");
      setBusy(false);
    }
  }

  return (
    <div>
      <button className="button" onClick={start} disabled={busy}>
        <Play className="size-5 fill-current" aria-hidden />
        {busy ? "Setting your table" : "Try a demo"}
      </button>
      <p className="mt-3 text-sm text-muted">No sign up. You get your own account: veg, avoiding peanuts, in Bengaluru.</p>
      {problem && <p role="alert" className="mt-3 rounded-xl bg-chilli-soft px-4 py-3 text-chilli">{problem}</p>}
    </div>
  );
}
