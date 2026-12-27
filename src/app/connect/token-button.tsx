"use client";

import { KeyRound } from "lucide-react";
import { useState } from "react";

export function TokenButton() {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/mcp-token", { method: "POST" });
      if (!response.ok) throw new Error();
      setToken((await response.json()).token);
    } catch {
      setError("We could not create a token. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card mt-8 space-y-5 p-6">
      <div className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-turmeric-soft"><KeyRound className="size-6" aria-hidden /></span>
        <div>
          <h2 className="text-lg font-semibold">Your token</h2>
          <p className="text-muted">It lets an assistant order as you, so treat it like a password. A new one stops the old one.</p>
        </div>
      </div>
      <button className="button" onClick={create} disabled={busy}>
        {busy ? "Creating" : "Create token"}
      </button>
      {error && <p role="alert" className="text-chilli">{error}</p>}
      {token && (
        <label className="block">
          Copy it now. We cannot show it again.
          <input className="field font-mono" readOnly value={token} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </div>
  );
}
