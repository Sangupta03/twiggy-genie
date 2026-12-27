// The page behind the shared link. New friends join first. Until then they see
// only the restaurant and the names, not anybody's allergies.

import Link from "next/link";
import { notFound } from "next/navigation";
import { Brand } from "@/app/brand";
import { ThemeToggle } from "@/app/theme-toggle";
import { db } from "@/db/client";
import { ServiceError } from "@/services/errors";
import { viewTable } from "@/services/table";
import { whoIsThis } from "../who";
import { JoinForm } from "./join-form";
import { TableRoom } from "./table-room";

export default async function TablePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const table = await viewTable(db, id).catch((error) => {
    if (error instanceof ServiceError) notFound();
    throw error;
  });
  const me = await whoIsThis(id);

  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between bg-brand px-4 py-3 text-on-brand lg:px-8">
        <Link href="/"><Brand /></Link>
        <ThemeToggle className="rounded-xl p-2.5 text-on-brand-muted hover:bg-brand-raised" />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
        {me ? (
          <TableRoom me={me} firstView={table} />
        ) : (
          <JoinForm tableId={id} restaurantName={table.restaurant.name} names={table.guests.map((guest) => guest.name)} closed={table.closed} />
        )}
      </main>
    </div>
  );
}
