// Signed in: the chat. Signed out: a short welcome.

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { pickCravings, pickIdeas } from "@/core/ideas";
import { mealNow } from "@/core/meal-time";
import { listSafeDishNames } from "@/services/catalog";
import { getProfile } from "@/services/profile";
import { AppShell } from "./app-shell";
import { Chat } from "./chat/chat";
import { describeProfile } from "./describe-profile";
import { Welcome } from "./welcome";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) return <Welcome />;

  // Genie cannot check a single dish without a profile.
  const profile = await getProfile(user.id);
  if (!profile) redirect("/profile");

  const dishNames = await listSafeDishNames(user.id);

  return (
    <AppShell current="/" userName={user.name} rules={describeProfile(profile)}>
      <Chat userName={user.name.split(" ")[0]} ideas={pickIdeas(mealNow(), dishNames)} cravings={pickCravings(dishNames)} />
    </AppShell>
  );
}
