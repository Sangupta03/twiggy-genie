// The only place that calculates delivery time.

export type Place = { lat: number; lng: number };

const EARTH_RADIUS_KM = 6371;
// Our estimates for a scooter in city traffic. The dataset gives no speed.
const ROAD_FACTOR = 1.3; // roads bend, so they are longer than a straight line
const SPEED_KM_PER_HOUR = 25;

// Straight-line distance on a round Earth (the haversine formula).
export function distanceKm(from: Place, to: Place): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const halfLat = Math.sin(radians(to.lat - from.lat) / 2);
  const halfLng = Math.sin(radians(to.lng - from.lng) / 2);
  const a =
    halfLat ** 2 + Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * halfLng ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function etaMinutes(prepMinutes: number[], restaurant: Place, address: Place): number {
  if (prepMinutes.length === 0) throw new RangeError("ETA needs at least one dish");

  // The kitchen cooks dishes side by side, so the slowest one decides.
  const prep = Math.max(...prepMinutes);
  const travel = ((distanceKm(restaurant, address) * ROAD_FACTOR) / SPEED_KM_PER_HOUR) * 60;
  const eta = Math.ceil(prep + travel);

  // Bad coordinates must be an error, not an ETA of "NaN minutes".
  if (!Number.isFinite(eta)) throw new RangeError("ETA needs valid times and coordinates");
  return eta;
}
