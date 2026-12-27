"use client";

// One form for both signing up and signing in.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/auth/client";

export function AuthForm({ mode }: { mode: "sign-up" | "sign-in" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isSignUp = mode === "sign-up";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    setBusy(true);
    setError("");
    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: String(form.get("name")), email, password })
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(result.error.message ?? "That did not work. Please try again.");
        return;
      }
      router.push(isSignUp ? "/profile" : "/");
      router.refresh();
    } catch {
      setError("We could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="text-4xl font-bold">{isSignUp ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-muted">{isSignUp ? "Next, you will tell us what you eat." : "Sign in to order with Genie."}</p>

      {/* method="post" keeps the password out of the URL if JavaScript has not loaded. */}
      <form method="post" onSubmit={submit} className="mt-8 space-y-5">
        {isSignUp && (
          <label className="block font-medium">
            Name
            <input className="field font-normal" name="name" autoComplete="name" required />
          </label>
        )}
        <label className="block font-medium">
          Email
          <input className="field font-normal" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="block font-medium">
          Password {isSignUp && <span className="font-normal text-muted">(8 characters or more)</span>}
          <input
            className="field font-normal"
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? 8 : undefined}
            required
          />
        </label>
        {error && <p role="alert" className="rounded-xl bg-chilli-soft px-4 py-3 text-chilli">{error}</p>}
        <button className="button w-full" disabled={busy}>
          {busy ? "Please wait" : isSignUp ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-muted">
        {isSignUp ? "Already have an account? " : "New here? "}
        <Link className="font-semibold text-leaf hover:text-leaf-strong" href={isSignUp ? "/sign-in" : "/sign-up"}>
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
