import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { TokenButton } from "./token-button";

export default async function ConnectPage() {
  if (!(await getCurrentUser())) redirect("/sign-in");

  return (
    <main className="mx-auto max-w-lg p-6">
      <Link className="underline" href="/">Home</Link>
      <h1 className="mt-4 text-2xl font-semibold">Connect an AI assistant</h1>
      <p className="mt-2">
        Your assistant needs this website&apos;s address followed by <code>/mcp</code>, and a token.
        The token lets it order food as you, so treat it like a password.
      </p>
      <TokenButton />
    </main>
  );
}
