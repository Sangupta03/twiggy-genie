// Orders on their way come first, with live tracking. Older ones are a list.

import { CircleCheck, CircleX, ReceiptText } from "lucide-react";
import Link from "next/link";
import type { OrderState } from "@/core/order-state";
import { OrderTracker } from "../chat/order-tracker";

type Order = {
  orderId: string;
  restaurantName: string;
  total: number;
  state: OrderState;
  placedAt: Date;
};

const isFinished = (order: Order) => order.state === "DELIVERED" || order.state === "CANCELLED";

export function OrderList({ orders }: { orders: Order[] }) {
  if (orders.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
        <ReceiptText className="mx-auto size-12 text-muted" strokeWidth={1.4} aria-hidden />
        <p className="mt-4 text-lg font-semibold">No orders yet</p>
        <p className="mt-1 mb-6 text-muted">Your first Safety Receipt is one message away.</p>
        <Link className="button" href="/">Order food</Link>
      </div>
    );
  }

  const active = orders.filter((order) => !isFinished(order));
  const past = orders.filter(isFinished);

  return (
    <div className="mt-8 space-y-10">
      {active.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">On the way to you</h2>
          {active.map((order) => <OrderTracker key={order.orderId} orderId={order.orderId} />)}
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Earlier</h2>
          <ul className="card mt-4 divide-y divide-line">
            {past.map((order) => <PastOrder key={order.orderId} order={order} />)}
          </ul>
        </section>
      )}
    </div>
  );
}

function PastOrder({ order }: { order: Order }) {
  const delivered = order.state === "DELIVERED";
  const Icon = delivered ? CircleCheck : CircleX;
  return (
    <li className="flex items-center gap-4 px-5 py-4">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${delivered ? "bg-leaf-soft text-leaf" : "bg-chilli-soft text-chilli"}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 grow">
        <p className="font-semibold">{order.restaurantName}</p>
        <p className="text-sm text-muted">{delivered ? "Delivered" : "Cancelled"}, ordered {formatTime(order.placedAt)}</p>
      </div>
      <span className="font-bold">₹{order.total}</span>
    </li>
  );
}

// Our server may be in another country, so always use Indian time.
function formatTime(date: Date): string {
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
}
