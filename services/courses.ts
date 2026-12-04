// courses.ts — nearby golf courses (through the nearby-courses Edge Function) and opening
// a course in the Google Maps app.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Linking } from "react-native";
import { distanceMeters } from "@/utils/distance";
import { supabase } from "./supabase";

export type CourseAccess = "public" | "semi_private" | "private" | "unknown";

export type NearbyCourse = {
  /** Google place id */
  id: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  rating: number | null;
  ratingCount: number;
  access: CourseAccess;
};

const CACHE_KEY = "nearbyCourses:v1";

/** Search distances the golfer can pick, in km */
export const RADIUS_OPTIONS_KM = [5, 10, 25, 50] as const;
export const DEFAULT_RADIUS_KM = 25;

/**
 * TEMPORARY, for testing before the Edge Function is deployed: with this key in .env.local the
 * app calls Google Places itself. Only in development builds. Remove the key from .env.local
 * once supabase/functions/nearby-courses is live; the key is readable by anyone with the app.
 */
const DEV_PLACES_KEY = __DEV__ ? process.env.EXPO_PUBLIC_GOOGLE_PLACES_KEY : undefined;

/**
 * Up to 60 courses within radiusKm of a point, verified first.
 * Throws an Error with a readable message on failure.
 */
export async function fetchNearbyCourses(latitude: number, longitude: number, radiusKm: number) {
  const radius = radiusKm * 1000;
  const courses = DEV_PLACES_KEY
    ? await fetchFromGoogleDirectly(DEV_PLACES_KEY, latitude, longitude, radius)
    : await fetchFromEdgeFunction(latitude, longitude, radius);
  // Keep the last list so the screen still has something on a course with no signal
  AsyncStorage.setItem(CACHE_KEY, JSON.stringify(courses)).catch(() => {});
  return courses;
}

async function fetchFromEdgeFunction(latitude: number, longitude: number, radius: number) {
  const { data, error } = await supabase.functions.invoke<{ courses: NearbyCourse[] }>(
    "nearby-courses",
    { body: { lat: latitude, lng: longitude, radius } },
  );
  if (error) {
    let detail = error.message;
    if (error instanceof FunctionsHttpError) {
      const body = await error.context.json().catch(() => null);
      if (body?.error) detail = body.error;
    }
    throw new Error(`Couldn't load nearby courses. ${detail}`);
  }
  return data?.courses ?? [];
}

// --- Development only: same request and sorting as the Edge Function ---------------------

type GooglePlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
};

/**
 * Test labels so the public-first order can be tried before the course_access table exists.
 * Matched by a lowercase piece of the course name. Check these before copying any into Supabase.
 */
const DEV_ACCESS: [namePart: string, access: CourseAccess][] = [
  ["shaganappi", "public"],
  ["mccall lake", "public"],
  ["maple ridge", "public"],
  ["confederation park", "public"],
  ["lakeview", "public"],
  ["calgary golf & country", "private"],
  ["earl grey", "private"],
  ["glencoe", "private"],
  ["canyon meadows", "private"],
  ["bearspaw", "private"],
  ["willow park", "private"],
  ["pinebrook", "private"],
];

function devAccess(name: string): CourseAccess {
  const lower = name.toLowerCase();
  return DEV_ACCESS.find(([part]) => lower.includes(part))?.[1] ?? "unknown";
}

// Nearby Search stops at 20 results, so we use Text Search, which pages up to 60.
const MAX_PAGES = 3;

async function fetchFromGoogleDirectly(
  key: string,
  latitude: number,
  longitude: number,
  radius: number,
) {
  const center = { latitude, longitude };
  // Text Search takes a rectangle; courses in its corners, outside the circle, are dropped below
  const dLat = radius / 111_320;
  const dLng = radius / (111_320 * Math.cos((latitude * Math.PI) / 180));
  const request = {
    textQuery: "golf course",
    includedType: "golf_course",
    strictTypeFiltering: true,
    pageSize: 20,
    rankPreference: "DISTANCE",
    locationRestriction: {
      rectangle: {
        low: { latitude: latitude - dLat, longitude: longitude - dLng },
        high: { latitude: latitude + dLat, longitude: longitude + dLng },
      },
    },
  };

  const found = new Map<string, GooglePlace>();
  let pageToken: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.location," +
          "places.rating,places.userRatingCount,places.businessStatus,nextPageToken",
      },
      body: JSON.stringify(pageToken ? { ...request, pageToken } : request),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(
        `Couldn't load nearby courses. Google said: ${body?.error?.message ?? res.status}`,
      );
    }
    const data = (await res.json()) as { places?: GooglePlace[]; nextPageToken?: string };
    for (const p of data.places ?? []) found.set(p.id, p);
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }

  return [...found.values()]
    .filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY")
    .filter((p) => distanceMeters(center, p.location) <= radius)
    .map((p): NearbyCourse => ({
      id: p.id,
      name: p.displayName?.text ?? "Golf course",
      address: p.formattedAddress ?? null,
      latitude: p.location.latitude,
      longitude: p.location.longitude,
      rating: p.rating ?? null,
      ratingCount: p.userRatingCount ?? 0,
      access: devAccess(p.displayName?.text ?? ""),
    }))
    .sort(byAccess);
}

/** The last list that loaded, or null */
export async function cachedNearbyCourses(): Promise<NearbyCourse[] | null> {
  try {
    const saved = await AsyncStorage.getItem(CACHE_KEY);
    return saved ? (JSON.parse(saved) as NearbyCourse[]) : null;
  } catch {
    return null;
  }
}

/**
 * Opens the course in the Google Maps app (or the website if the app isn't installed),
 * where the golfer can get directions.
 */
export function openInGoogleMaps(course: NearbyCourse) {
  const params = new URLSearchParams({
    api: "1",
    query: course.name,
    query_place_id: course.id,
  });
  return Linking.openURL(`https://www.google.com/maps/search/?${params.toString()}`);
}

/** Verified courses first (public, semi-private, private), then unverified */
const ACCESS_ORDER: Record<CourseAccess, number> = {
  public: 0,
  semi_private: 1,
  private: 2,
  unknown: 3,
};

/** For Array.sort. Stable, so courses with the same access keep their order (e.g. nearest first). */
export const byAccess = (a: NearbyCourse, b: NearbyCourse) =>
  ACCESS_ORDER[a.access] - ACCESS_ORDER[b.access];

/** true once someone has labelled the course public, semi-private or private */
export const isVerified = (c: NearbyCourse) => c.access !== "unknown";

export const ACCESS_LABEL: Record<CourseAccess, string> = {
  public: "Public",
  semi_private: "Semi-private",
  private: "Private",
  unknown: "Unverified",
};
