// Where the host starts a Safe Table.

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { searchRestaurants } from "@/services/catalog";
import { getProfile } from "@/services/profile";
import { listOpenTables } from "@/services/table";
import { AppShell } from "../app-shell";
import { describeProfile } from "../describe-profile";
import { StartTable } from "./start-table";

export default async function TablesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const profile = await getProfile(user.id);
  if (!profile) redirect("/profile");

  const [{ restaurants }, tables] = await Promise.all([searchRestaurants(user.id, {}), listOpenTables(user.id)]);

  return (
    <AppShell current="/table" userName={user.name} rules={describeProfile(profile)}>
      <div className="mx-auto w-full max-w-4xl px-4 py-8 lg:px-8">
        <h1 className="text-3xl font-bold sm:text-4xl">Safe Table</h1>
        <p className="mt-2 max-w-prose text-muted">
          Order together. Choose a restaurant, share the link, and each friend adds their own diet
          and allergens. Shared dishes are checked against everyone.
        </p>
        <StartTable restaurants={restaurants} openTables={tables} />
      </div>
    </AppShell>
  );
}
