"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/auth/client";

export function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  async function signOut() {
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setFailed(true);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <button className={className} onClick={signOut} aria-label="Sign out" title="Sign out">
      <LogOut className="size-5" aria-hidden />
      {failed && <span role="alert" className="text-sm">Try again</span>}
    </button>
  );
}
