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
      router.push("/profile");
      router.refresh();
    } catch {
      setError("We could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-semibold">{isSignUp ? "Create your account" : "Sign in"}</h1>

      {/* method="post" keeps the password out of the URL if JavaScript has not loaded. */}
      <form method="post" onSubmit={submit} className="mt-6 space-y-4">
        {isSignUp && (
          <label className="block">
            Name
            <input className="field" name="name" autoComplete="name" required />
          </label>
        )}
        <label className="block">
          Email
          <input className="field" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="block">
          Password {isSignUp && "(8 characters or more)"}
          <input
            className="field"
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? 8 : undefined}
            required
          />
        </label>
        {error && <p role="alert" className="text-chilli">{error}</p>}
        <button className="button" disabled={busy}>
          {busy ? "Please wait" : isSignUp ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6">
        {isSignUp ? "Already have an account? " : "New here? "}
        <Link className="underline" href={isSignUp ? "/sign-in" : "/sign-up"}>
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </main>
  );
}
