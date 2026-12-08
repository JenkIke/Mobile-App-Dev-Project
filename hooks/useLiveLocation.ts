// useLiveLocation.ts — follows the phone's GPS position while the screen is open (high accuracy,
// about once a second), for live distances during a round.
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import type { LatLng } from "@/utils/distance";

export type LiveLocation = {
  position: LatLng | null;
  /** Estimated GPS error in metres; bigger is worse */
  accuracy: number | null;
  denied: boolean;
};

export function useLiveLocation(): LiveLocation {
  const [state, setState] = useState<LiveLocation>({
    position: null,
    accuracy: null,
    denied: false,
  });

  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;

    Location.requestForegroundPermissionsAsync().then(async ({ granted }) => {
      if (cancelled) return;
      if (!granted) {
        setState((s) => ({ ...s, denied: true }));
        return;
      }
      const sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 1 },
        (fix) =>
          setState({
            position: { latitude: fix.coords.latitude, longitude: fix.coords.longitude },
            accuracy: fix.coords.accuracy ?? null,
            denied: false,
          }),
      );
      if (cancelled) sub.remove();
      else subscription = sub;
    });

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  return state;
}
