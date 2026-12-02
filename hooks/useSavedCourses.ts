// useSavedCourses.ts — the golfer's favourite and recently viewed courses, kept on the phone
// (AsyncStorage) so they work without signal and for guests.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import type { NearbyCourse } from "@/services/courses";

const FAVOURITES_KEY = "courses:favourites:v1";
const RECENT_KEY = "courses:recent:v1";
const MAX_RECENT = 10;

async function read(key: string): Promise<NearbyCourse[]> {
  try {
    const saved = await AsyncStorage.getItem(key);
    return saved ? (JSON.parse(saved) as NearbyCourse[]) : [];
  } catch {
    return [];
  }
}

function write(key: string, courses: NearbyCourse[]) {
  AsyncStorage.setItem(key, JSON.stringify(courses)).catch(() => {});
}

export function useSavedCourses() {
  const [favourites, setFavourites] = useState<NearbyCourse[]>([]);
  /** Most recent first */
  const [recent, setRecent] = useState<NearbyCourse[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([read(FAVOURITES_KEY), read(RECENT_KEY)]).then(([favs, recents]) => {
      if (cancelled) return;
      setFavourites(favs);
      setRecent(recents);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const isFavourite = useCallback(
    (id: string) => favourites.some((c) => c.id === id),
    [favourites],
  );

  const toggleFavourite = useCallback((course: NearbyCourse) => {
    setFavourites((current) => {
      const next = current.some((c) => c.id === course.id)
        ? current.filter((c) => c.id !== course.id)
        : [...current, course];
      write(FAVOURITES_KEY, next);
      return next;
    });
  }, []);

  /** Moves the course to the front of Recent */
  const addRecent = useCallback((course: NearbyCourse) => {
    setRecent((current) => {
      const next = [course, ...current.filter((c) => c.id !== course.id)].slice(0, MAX_RECENT);
      write(RECENT_KEY, next);
      return next;
    });
  }, []);

  return { favourites, recent, isFavourite, toggleFavourite, addRecent };
}
