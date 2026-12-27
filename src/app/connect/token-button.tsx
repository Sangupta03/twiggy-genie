"use client";

import { Check, Copy, KeyRound } from "lucide-react";
import { useState } from "react";

type Connection = { address: string; token: string };

export function TokenButton() {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/mcp-token", { method: "POST" });
      if (!response.ok) throw new Error();
      const { token } = await response.json();
      setConnection({ address: `${window.location.origin}/mcp`, token });
    } catch {
      setError("We could not create a token. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card mt-8 space-y-6 p-6">
      <div className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-turmeric-soft"><KeyRound className="size-6" aria-hidden /></span>
        <div>
          <h2 className="text-lg font-semibold">Your connection</h2>
          <p className="text-muted">The token lets an assistant order as you, so treat it like a password. A new one stops the old one.</p>
        </div>
      </div>
      <button className="button" onClick={create} disabled={busy}>
        {busy ? "Creating" : connection ? "Create a new token" : "Create token"}
      </button>
      {error && <p role="alert" className="text-chilli">{error}</p>}

      {connection && (
        <div className="space-y-5 border-t border-line pt-6">
          <p className="font-medium">Copy these three into your assistant. We cannot show the token again.</p>
          {/* A key makes the "Copied" mark start fresh for a new token. */}
          <CopyField label="Address (URL)" value={connection.address} />
          <CopyField label="Header name" value="Authorization" />
          <CopyField key={connection.token} label="Header value" value={`Bearer ${connection.token}`} />
          <p className="text-sm text-muted">Choose “Streamable HTTP” if it asks for the connection type.</p>
        </div>
      )}
    </div>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value).then(() => setCopied(true), () => {});
  }

  return (
    <div>
      <label className="block font-medium">
        {label}
        <input className="field font-mono text-sm font-normal" readOnly value={value} onFocus={(event) => event.target.select()} />
      </label>
      <button className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-leaf-soft px-3 py-1.5 text-sm font-semibold text-leaf hover:bg-leaf hover:text-on-leaf" onClick={copy}>
        {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {copied ? "Copied" : `Copy ${label.toLowerCase()}`}
      </button>
    </div>
  );
}
