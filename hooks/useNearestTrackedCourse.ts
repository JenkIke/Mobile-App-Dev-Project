// useNearestTrackedCourse.ts — the closest course with round tracking, for Home's "Ready to play?"
// card. Uses the bundled hole data (no Google Places search) and only looks up the phone's
// position when location permission was already given, so Home never asks for it. Checks again
// each time Home comes back into view (e.g. after location was allowed on the Play tab).
import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { nearestTrackedCourse } from "@/services/courseHoles";

/** Courses farther than this aren't worth suggesting */
const MAX_DISTANCE_M = 50_000;

export function useNearestTrackedCourse() {
  const [nearest, setNearest] = useState<ReturnType<typeof nearestTrackedCourse>>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        try {
          const { granted } = await Location.getForegroundPermissionsAsync();
          if (!granted) return;
          // A recent saved fix is instant; otherwise wait for a fresh one
          const fix =
            (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 })) ??
            (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
          if (cancelled) return;
          setNearest(nearestTrackedCourse(fix.coords, MAX_DISTANCE_M));
        } catch {
          // No position (location services off, no fix): Home keeps its general message
        }
      })();
      return () => {
        cancelled = true;
      };
    }, []),
  );

  return nearest;
}
