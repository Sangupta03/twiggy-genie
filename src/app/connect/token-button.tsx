"use client";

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
    <div className="mt-6 space-y-4">
      <p>Creating a new token stops the old one from working.</p>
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
