// The frame around every signed-in page: a side menu on computers, and a top
// bar on phones.

import { Leaf, MapPin, Plug, ReceiptText, ShieldBan, UserRound, Users, UtensilsCrossed, Wallet } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./brand";
import type { Rule } from "./describe-profile";
import { SignOutButton } from "./sign-out-button";
import { ThemeToggle } from "./theme-toggle";

const PAGES = [
  { href: "/", label: "Order food", Icon: UtensilsCrossed },
  { href: "/table", label: "Safe Table", Icon: Users },
  { href: "/orders", label: "My orders", Icon: ReceiptText },
  { href: "/profile", label: "My profile", Icon: UserRound },
  { href: "/connect", label: "Connect an AI", Icon: Plug },
];

const RULE_ICONS = {
  diet: { Icon: Leaf, colour: "text-[#7fdc9f]" },
  allergen: { Icon: ShieldBan, colour: "text-[#ff9d85]" },
  budget: { Icon: Wallet, colour: "text-turmeric" },
  city: { Icon: MapPin, colour: "text-[#8fcdf0]" },
};

type Props = {
  current: "/" | "/table" | "/orders" | "/profile" | "/connect";
  userName: string;
  rules: Rule[]; // empty until the profile is saved
  children: ReactNode;
};

export function AppShell({ current, userName, rules, children }: Props) {
  const iconButton = "rounded-xl p-2.5 text-on-brand-muted transition-colors hover:bg-brand-raised hover:text-on-brand";

  return (
    <div className="flex h-dvh flex-col lg:flex-row">
      <header className="flex shrink-0 items-center gap-1 bg-brand px-3 py-2 text-on-brand lg:w-64 lg:flex-col lg:items-stretch lg:gap-8 lg:p-5">
        <div className="mr-auto lg:mr-0"><Brand /></div>

        <nav aria-label="Main" className="flex gap-1 lg:flex-col">
          {PAGES.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={current === href ? "page" : undefined}
              className="flex items-center gap-3 rounded-xl p-2.5 font-medium text-on-brand-muted transition-colors hover:bg-brand-raised hover:text-on-brand aria-[current]:bg-brand-raised aria-[current]:text-on-brand lg:px-3.5 lg:py-3"
            >
              <Icon className="size-5" aria-hidden />
              <span className="sr-only lg:not-sr-only">{label}</span>
            </Link>
          ))}
        </nav>

        <section aria-label="You" className="hidden rounded-2xl bg-brand-raised p-4 lg:mt-auto lg:block">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-turmeric text-lg font-bold text-[#17211b]" aria-hidden>
              {userName.charAt(0).toUpperCase()}
            </span>
            <p className="min-w-0 truncate font-semibold">{userName}</p>
          </div>
          {rules.length > 0 && (
            <ul className="mt-4 space-y-2.5 text-sm">
              {rules.map(({ kind, label }) => {
                const { Icon, colour } = RULE_ICONS[kind];
                return (
                  <li key={label} className="flex items-center gap-2.5">
                    <Icon className={`size-4 shrink-0 ${colour}`} aria-hidden />
                    {label}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="flex items-center gap-1 lg:justify-between">
          <ThemeToggle className={iconButton} />
          <SignOutButton className={iconButton} />
        </div>
      </header>

      <main className="flex min-h-0 min-w-0 grow flex-col overflow-y-auto">{children}</main>
    </div>
  );
}
