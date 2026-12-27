import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { getProfile } from "@/services/profile";
import { AppShell } from "../app-shell";
import { describeProfile } from "../describe-profile";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const profile = await getProfile(user.id);

  return (
    <AppShell current="/profile" userName={user.name} rules={profile ? describeProfile(profile) : []}>
      <div className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
        <h1 className="text-3xl font-bold sm:text-4xl">What do you eat?</h1>
        <p className="mt-2 text-muted">We check every dish against this before you can order it.</p>
        <ProfileForm profile={profile} />
      </div>
    </AppShell>
  );
}
