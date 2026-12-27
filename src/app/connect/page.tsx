import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { getProfile } from "@/services/profile";
import { AppShell } from "../app-shell";
import { describeProfile } from "../describe-profile";
import { TokenButton } from "./token-button";

export default async function ConnectPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const profile = await getProfile(user.id);

  return (
    <AppShell current="/connect" userName={user.name} rules={profile ? describeProfile(profile) : []}>
      <div className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
        <h1 className="text-3xl font-bold sm:text-4xl">Connect an AI assistant</h1>
        <p className="mt-2 max-w-prose text-muted">
          Order from any assistant that supports MCP. It needs this website&apos;s address followed
          by <code className="rounded bg-raised px-1.5 py-0.5 text-ink">/mcp</code>, and a token. Your safety rules apply there too.
        </p>
        <TokenButton />
      </div>
    </AppShell>
  );
}
