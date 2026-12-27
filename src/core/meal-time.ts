// Which meal is it time for? Used by the example orders and by Genie.

export type Meal = "breakfast" | "lunch" | "snacks" | "dinner" | "late night";

export function mealAt(hour: number): Meal {
  if (hour < 5) return "late night";
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 19) return "snacks";
  if (hour < 23) return "dinner";
  return "late night";
}

// Our server runs in another country, so ask for the hour in India.
export function mealNow(now = new Date()): Meal {
  const hour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" });
  return mealAt(Number(hour.format(now)));
}
