import { expect, test } from "vitest";
import { canCancel, orderState, type OrderState } from "./order-state";

const at = (minutesSincePlaced: number, cancelled = false) =>
  orderState({ minutesSincePlaced, prepMinutes: 20, etaMinutes: 35, cancelled });

test.each<[number, OrderState]>([
  [0, "PLACED"],
  [0.9, "PLACED"],
  [1, "ACCEPTED"],
  [3, "PREPARING"],
  [19.9, "PREPARING"],
  [20, "OUT_FOR_DELIVERY"],
  [35, "DELIVERED"],
  [9999, "DELIVERED"],
])("after %s minutes the order is %s", (minutes, state) => {
  expect(at(minutes)).toBe(state);
});

test("a cancelled order stays cancelled", () => {
  expect(at(9999, true)).toBe("CANCELLED");
});

test.each<[OrderState, boolean]>([
  ["PLACED", true],
  ["ACCEPTED", true],
  ["PREPARING", false],
  ["OUT_FOR_DELIVERY", false],
  ["DELIVERED", false],
  ["CANCELLED", false],
])("cancelling when %s: allowed is %s", (state, allowed) => {
  expect(canCancel(state)).toBe(allowed);
});
