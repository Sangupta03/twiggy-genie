// The cities in the dataset, with the centre of each one.
// We have no map service to look up a typed address, so delivery time is
// measured to the city centre.

import type { Place } from "./eta";

export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"] as const;

export type City = (typeof CITIES)[number];

export const CITY_CENTRES: Record<City, Place> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Pune: { lat: 18.5204, lng: 73.8567 },
};
