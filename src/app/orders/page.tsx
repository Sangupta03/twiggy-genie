import { redirect } from "next/navigation";
import { getCurrentUser } from "@/auth/session";
import { listOrders } from "@/services/orders";
import { getProfile } from "@/services/profile";
import { AppShell } from "../app-shell";
import { describeProfile } from "../describe-profile";
import { OrderList } from "./order-list";

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const [profile, orders] = await Promise.all([getProfile(user.id), listOrders(user.id)]);

  return (
    <AppShell current="/orders" userName={user.name} rules={profile ? describeProfile(profile) : []}>
      <div className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-8">
        <h1 className="text-3xl font-bold sm:text-4xl">My orders</h1>
        <OrderList orders={orders} />
      </div>
    </AppShell>
  );
}
