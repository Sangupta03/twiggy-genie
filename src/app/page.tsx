// A placeholder. The chat replaces this in step 7.

import Link from "next/link";
import { getCurrentUser } from "@/auth/session";
import { SignOutButton } from "./sign-out-button";

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Twiggy Genie</h1>
      {user ? (
        <div className="mt-4 space-y-4">
          <p>Signed in as {user.name}</p>
          <Link className="button" href="/profile">Your profile</Link>
          <p><Link className="underline" href="/connect">Connect an AI assistant</Link></p>
          <div><SignOutButton /></div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <p>Tell us your diet and allergies once. We check every dish against them.</p>
          <Link className="button" href="/sign-up">Create account</Link>
          <p><Link className="underline" href="/sign-in">Sign in</Link></p>
        </div>
      )}
    </main>
  );
}
