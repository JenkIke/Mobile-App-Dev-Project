// useNearbyCourses.ts — asks for location, then loads golf courses within radiusKm of the phone
// (verified first). Searches again when radiusKm changes.
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { cachedNearbyCourses, fetchNearbyCourses, type NearbyCourse } from "@/services/courses";
import type { LatLng } from "@/utils/distance";

type Status =
  | "loading" // finding the phone or loading courses
  | "ready"
  | "denied" // location permission refused
  | "error"; // couldn't load; `courses` may still hold the last saved list

type NearbyState = {
  status: Status;
  position: LatLng | null;
  courses: NearbyCourse[];
  error: string | null;
  /** true when `courses` is the saved list from an earlier visit */
  offline: boolean;
  /** The distance this result was loaded for */
  radiusKm: number | null;
};

const START: NearbyState = {
  status: "loading",
  position: null,
  courses: [],
  error: null,
  offline: false,
  radiusKm: null,
};

async function findCourses(radiusKm: number): Promise<NearbyState> {
  let position: LatLng | null = null;
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return { ...START, status: "denied", radiusKm };

    // A recent saved fix is instant; otherwise wait for a fresh one
    const fix =
      (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    position = { latitude: fix.coords.latitude, longitude: fix.coords.longitude };

    const courses = await fetchNearbyCourses(position.latitude, position.longitude, radiusKm);
    return { status: "ready", position, courses, error: null, offline: false, radiusKm };
  } catch (e) {
    const saved = await cachedNearbyCourses();
    return {
      status: "error",
      position,
      courses: saved ?? [],
      error: e instanceof Error ? e.message : "Couldn't load nearby courses.",
      offline: saved !== null,
      radiusKm,
    };
  }
}

export function useNearbyCourses(radiusKm: number) {
  const [state, setState] = useState<NearbyState>(START);

  useEffect(() => {
    let cancelled = false;
    findCourses(radiusKm).then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [radiusKm]);

  /** Load again (pull to refresh, "Try again"); keeps the current list on screen meanwhile */
  const refresh = useCallback(() => {
    setState((s) => ({ ...s, status: "loading", error: null }));
    findCourses(radiusKm).then(setState);
  }, [radiusKm]);

  // While a new distance is loading, keep showing the old list but report "loading"
  const status: Status = state.radiusKm === radiusKm ? state.status : "loading";
  return { ...state, status, refresh };
}
