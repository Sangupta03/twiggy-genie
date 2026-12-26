// Signed in: the chat. Signed out: a short welcome.

import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { getProfile } from "@/services/profile";
import { Chat } from "./chat/chat";
import { SignOutButton } from "./sign-out-button";

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="space-y-4 p-6">
        <h1 className="text-2xl font-semibold">Twiggy Genie</h1>
        <p>Tell us your diet and allergies once. We check every dish against them.</p>
        <Link className="button" href="/sign-up">Create account</Link>
        <p><Link className="underline" href="/sign-in">Sign in</Link></p>
      </main>
    );
  }

  // Genie cannot check a single dish without a profile.
  if (!(await getProfile(user.id))) redirect("/profile");

  return (
    <main>
      <header className="flex flex-wrap items-center gap-4 p-4">
        <h1 className="grow text-2xl font-semibold">Twiggy Genie</h1>
        <Link className="underline" href="/profile">Profile</Link>
        <Link className="underline" href="/connect">Connect</Link>
        <SignOutButton />
      </header>
      <Chat />
    </main>
  );
}
