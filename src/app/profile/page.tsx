import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { getProfile } from "@/services/profile";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const profile = await getProfile(user.id);

  return (
    <main className="mx-auto max-w-lg p-6">
      <Link className="underline" href="/">Home</Link>
      <h1 className="mt-4 text-2xl font-semibold">Your profile</h1>
      <p className="mt-2">We check every dish against this before you can order it.</p>
      <ProfileForm profile={profile} />
    </main>
  );
}
