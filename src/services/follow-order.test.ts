import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { orders } from "../db/schema";
import { addToCart } from "./cart";
import { followOrder } from "./follow-order";
import { cancelOrder, placeOrder } from "./orders";
import { previewOrder } from "./preview";
import { db, resetDb } from "./test-db";

vi.mock("../db/client", () => import("./test-db"));

let orderId: string;

beforeEach(async () => {
  await resetDb();
  await addToCart("asha", "SAFE", 1);
  const result = await placeOrder("asha", (await previewOrder("asha")).confirmationId);
  if (result.status === "placed") orderId = result.orderId;
});

afterEach(() => {
  vi.useRealTimers();
});

const follow = (userId = "asha", stopAfter = 300) =>
  followOrder(userId, orderId, { every: 10, stopAfter, signal: new AbortController().signal });

// Pretends that the order was placed earlier.
const placedMinutesAgo = (minutes: number) =>
  db.update(orders).set({ placedAt: new Date(Date.now() - minutes * 60_000) }).where(eq(orders.id, orderId));

test("speaks only when something changes, and stops when it is delivered", async () => {
  const states: string[] = [];
  for await (const order of follow("asha", 5000)) {
    states.push(order.state);
    if (order.state === "PLACED") await placedMinutesAgo(5);
    if (order.state === "PREPARING") await placedMinutesAgo(500);
  }
  expect(states).toEqual(["PLACED", "PREPARING", "DELIVERED"]);
});

test("stays quiet when nothing happens", async () => {
  let news = 0;
  for await (const order of follow()) if (order) news += 1;
  expect(news).toBe(1);
});

test("reports a cancellation made somewhere else", async () => {
  const states: string[] = [];
  for await (const order of follow("asha", 5000)) {
    states.push(order.state);
    if (order.state === "PLACED") await cancelOrder("asha", orderId);
  }
  expect(states).toEqual(["PLACED", "CANCELLED"]);
});

test("another user cannot follow it", async () => {
  await expect(follow("ravi").next()).rejects.toMatchObject({ code: "ORDER_NOT_FOUND" });
});
