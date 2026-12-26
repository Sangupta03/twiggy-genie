"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/auth/client";

export function SignOutButton() {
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
    <>
      <button className="cursor-pointer underline" onClick={signOut}>Sign out</button>
      {failed && <span role="alert" className="ml-2 text-chilli">Could not sign out. Try again.</span>}
    </>
  );
}
