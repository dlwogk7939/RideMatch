import type { Coordinate } from "./types";

const EARTH_RADIUS_KM = 6371.0088;

export function isValidCoordinate(value?: Coordinate): value is Coordinate {
  return Boolean(
    value &&
      Number.isFinite(value.latitude) &&
      Number.isFinite(value.longitude) &&
      value.latitude >= -90 &&
      value.latitude <= 90 &&
      value.longitude >= -180 &&
      value.longitude <= 180,
  );
}

export function haversineKm(a: Coordinate, b: Coordinate) {
  if (!isValidCoordinate(a) || !isValidCoordinate(b)) {
    throw new Error("Invalid coordinates.");
  }
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latDelta = radians(b.latitude - a.latitude);
  const lonDelta = radians(b.longitude - a.longitude);
  const lat1 = radians(a.latitude);
  const lat2 = radians(b.latitude);
  const h =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(lonDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function routeDistanceKm(
  origin: Coordinate,
  stops: Coordinate[],
  destination: Coordinate,
) {
  let total = 0;
  let current = origin;
  for (const stop of stops) {
    total += haversineKm(current, stop);
    current = stop;
  }
  return total + haversineKm(current, destination);
}

export function insertionCostKm(
  origin: Coordinate,
  stops: Coordinate[],
  candidate: Coordinate,
  destination: Coordinate,
) {
  const baseline = routeDistanceKm(origin, stops, destination);
  let best = Number.POSITIVE_INFINITY;
  let bestIndex = 0;
  for (let index = 0; index <= stops.length; index += 1) {
    const distance = routeDistanceKm(
      origin,
      [...stops.slice(0, index), candidate, ...stops.slice(index)],
      destination,
    );
    const cost = distance - baseline;
    if (cost < best) {
      best = cost;
      bestIndex = index;
    }
  }
  return { costKm: best, index: bestIndex };
}
