// distance.ts â€” straight-line distance between two GPS points (Haversine formula)

export type LatLng = { latitude: number; longitude: number };

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Distance in metres between two points */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Golf distances are in yards */
export const yardsBetween = (a: LatLng, b: LatLng) => Math.round(distanceMeters(a, b) * 1.09361);

/** Length of a line through several points, in yards */
export function pathYards(points: LatLng[]): number {
  let meters = 0;
  for (let i = 1; i < points.length; i++) meters += distanceMeters(points[i - 1], points[i]);
  return Math.round(meters * 1.09361);
}

/** Compass direction from a to b in degrees (0 = north), used to turn the map down the hole */
export function bearing(a: LatLng, b: LatLng): number {
  const dLng = toRad(b.longitude - a.longitude);
  const y = Math.sin(dLng) * Math.cos(toRad(b.latitude));
  const x =
    Math.cos(toRad(a.latitude)) * Math.sin(toRad(b.latitude)) -
    Math.sin(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** The point `meters` away from `from` in compass direction `bearingDeg` (fine for short hops) */
export function offset(from: LatLng, bearingDeg: number, meters: number): LatLng {
  const angle = toRad(bearingDeg);
  return {
    latitude: from.latitude + ((meters * Math.cos(angle)) / EARTH_RADIUS_M) * (180 / Math.PI),
    longitude:
      from.longitude +
      ((meters * Math.sin(angle)) / (EARTH_RADIUS_M * Math.cos(toRad(from.latitude)))) *
        (180 / Math.PI),
  };
}

export const midpoint = (a: LatLng, b: LatLng): LatLng => ({
  latitude: (a.latitude + b.latitude) / 2,
  longitude: (a.longitude + b.longitude) / 2,
});

/** "850 m", "2.4 km", "12 km" */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  const km = meters / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** Format a golf shot or hole distance. */
export function formatGolfDistance(
  meters: number,
  units: "yards" | "metres" = "yards"
): string {
  if (units === "yards") {
    return `${Math.round(meters / 0.9144)} yd`;
  }

  return `${Math.round(meters)} m`;
}

/** true when the point is inside the polygon (ray casting; fine for small shapes like a green) */
export function insidePolygon(point: LatLng, polygon: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (
      a.latitude > point.latitude !== b.latitude > point.latitude &&
      point.longitude <
        ((b.longitude - a.longitude) * (point.latitude - a.latitude)) / (b.latitude - a.latitude) +
          a.longitude
    ) {
      inside = !inside;
    }
  }
  return inside;
}
