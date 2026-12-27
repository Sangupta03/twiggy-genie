// The Safety Receipt: every check our rules made, printed like a kitchen slip
// It only prints. The checks were already decided by code on the server

import type { Check, CheckStatus, Receipt } from "@/core/types";

const WORDS: Record<CheckStatus, string> = { pass: "PASS", confirm: "ASK", block: "BLOCK" };
const COLOURS: Record<CheckStatus, string> = { pass: "text-paper-pass", confirm: "text-paper-ink", block: "text-paper-block" };
const ICONS: Record<CheckStatus, string> = {
  pass: "M2 7l3 3 5-7", // a tick
  confirm: "M6 1v6M6 10v1", // an exclamation mark
  block: "M2 2l8 8M10 2l-8 8", // a cross
};

export function SafetyReceipt({ receipt }: { receipt: Receipt }) {
  const sections = [
    ...receipt.dishes.map((dish) => ({ id: dish.dishId, title: dish.name, checks: dish.checks })),
    { id: "order", title: "Whole order", checks: receipt.order },
  ];
  const all = sections.flatMap((section) => section.checks);
  const blocked = all.filter((check) => check.status === "block").length;

  return (
    <section aria-label="Safety Receipt" className="receipt p-4 pb-8 font-mono text-sm">
      <h2 className="font-mono text-center font-semibold uppercase">Safety Receipt</h2>
      <p className="border-b border-dashed border-paper-ink/40 pb-3 text-center text-xs">Checked by code, not by AI</p>

      {sections.map((section) => (
        <div key={section.id} className="mt-3">
          <h3 className="font-semibold">{section.title}</h3>
          <ul>
            {section.checks.map((check) => (
              <CheckLine key={check.message} check={check} position={all.indexOf(check)} />
            ))}
          </ul>
        </div>
      ))}

      <p className="mt-3 border-t border-dashed border-paper-ink/40 pt-3 text-center font-semibold">
        {all.length} checks, {blocked} blocked
      </p>
    </section>
  );
}

// Lines appear one after another, like a printer.
function CheckLine({ check, position }: { check: Check; position: number }) {
  return (
    <li className="print-line flex gap-2 py-0.5" style={{ animationDelay: `${position * 120}ms` }}>
      <span className={`flex w-16 shrink-0 items-center gap-1 font-semibold ${COLOURS[check.status]}`}>
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d={ICONS[check.status]} />
        </svg>
        {WORDS[check.status]}
      </span>
      <span>{check.message}</span>
    </li>
  );
}
