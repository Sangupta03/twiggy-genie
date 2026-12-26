// Works out where an order is from the time since it was placed.
// There is no background timer: ask again later and the answer moves on.

export type OrderState =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

const ACCEPTED_AFTER = 1; // minutes
const PREPARING_AFTER = 3;

export type OrderTimes = {
  minutesSincePlaced: number;
  prepMinutes: number;
  etaMinutes: number;
  cancelled: boolean;
};

export function orderState(times: OrderTimes): OrderState {
  if (times.cancelled) return "CANCELLED";
  if (times.minutesSincePlaced >= times.etaMinutes) return "DELIVERED";
  if (times.minutesSincePlaced >= times.prepMinutes) return "OUT_FOR_DELIVERY";
  if (times.minutesSincePlaced >= PREPARING_AFTER) return "PREPARING";
  if (times.minutesSincePlaced >= ACCEPTED_AFTER) return "ACCEPTED";
  return "PLACED";
}

// Once cooking starts, the food would be wasted.
export function canCancel(state: OrderState): boolean {
  return state === "PLACED" || state === "ACCEPTED";
}
