// nearby-courses — finds up to 60 golf courses near a point with Google Places (New) Text Search,
// adds each course's public/private status from the course_access table, and returns them
// verified first (public, semi-private, private), then unverified. Within each group they stay
// nearest first.
//
// The Google key stays on the server (GOOGLE_PLACES_KEY secret), so it is never in the app.
// Deploy: see supabase/README.md
import { createClient } from "jsr:@supabase/supabase-js@2";

type Access = "public" | "semi_private" | "private" | "unknown";

type GooglePlace = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
};

const ACCESS_ORDER: Record<Access, number> = { public: 0, semi_private: 1, private: 2, unknown: 3 };
const MAX_RADIUS_M = 50_000;
// Nearby Search stops at 20 results, so we use Text Search, which pages up to 60 (3 x 20)
const MAX_PAGES = 3;
const DEFAULT_RADIUS_M = 25_000;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

/** Straight-line distance in metres (Haversine) */
function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(toRad(lat2 - lat1) / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

const isCoord = (n: unknown, limit: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= limit;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const googleKey = Deno.env.get("GOOGLE_PLACES_KEY");
  if (!googleKey) return json({ error: "GOOGLE_PLACES_KEY secret is not set" }, 500);

  let body: { lat?: unknown; lng?: unknown; radius?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Body must be JSON" }, 400);
  }
  const { lat, lng } = body;
  if (!isCoord(lat, 90) || !isCoord(lng, 180)) {
    return json({ error: "lat and lng are required numbers" }, 400);
  }
  const radius =
    typeof body.radius === "number" && body.radius > 0
      ? Math.min(body.radius, MAX_RADIUS_M)
      : DEFAULT_RADIUS_M;

  // 1. Ask Google for golf courses, nearest first. Text Search takes a rectangle, so courses
  //    in its corners (outside the circle) are dropped afterwards.
  const dLat = radius / 111_320;
  const dLng = radius / (111_320 * Math.cos((lat * Math.PI) / 180));
  const request = {
    textQuery: "golf course",
    includedType: "golf_course",
    strictTypeFiltering: true,
    pageSize: 20,
    rankPreference: "DISTANCE",
    locationRestriction: {
      rectangle: {
        low: { latitude: lat - dLat, longitude: lng - dLng },
        high: { latitude: lat + dLat, longitude: lng + dLng },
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
        "X-Goog-Api-Key": googleKey,
        // Only ask for what we show: the field mask decides the price
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.location," +
          "places.rating,places.userRatingCount,places.businessStatus,nextPageToken",
      },
      body: JSON.stringify(pageToken ? { ...request, pageToken } : request),
    });
    if (!res.ok) {
      console.error("Places error", res.status, await res.text());
      return json({ error: "Google Places request failed" }, 502);
    }
    const data = (await res.json()) as { places?: GooglePlace[]; nextPageToken?: string };
    for (const p of data.places ?? []) found.set(p.id, p);
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }
  const places = [...found.values()].filter(
    (p) => distanceMeters(lat, lng, p.location.latitude, p.location.longitude) <= radius,
  );
  const open = places.filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY");

  // 2. Look up public/private labels, and add courses we haven't seen before as 'unknown'
  const accessById = new Map<string, Access>();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  if (serviceKey && supabaseUrl && open.length > 0) {
    const db = createClient(supabaseUrl, serviceKey);
    const ids = open.map((p) => p.id);
    const { data, error } = await db
      .from("course_access")
      .select("google_place_id, access")
      .in("google_place_id", ids);
    if (error) console.error("course_access read failed", error.message);
    for (const row of data ?? []) accessById.set(row.google_place_id, row.access as Access);

    const unseen = open.filter((p) => !accessById.has(p.id));
    if (unseen.length > 0) {
      const { error: insertError } = await db.from("course_access").upsert(
        unseen.map((p) => ({ google_place_id: p.id, name: p.displayName?.text ?? "Golf course" })),
        { onConflict: "google_place_id", ignoreDuplicates: true },
      );
      if (insertError) console.error("course_access insert failed", insertError.message);
    }
  }

  // 3. Verified (public, semi-private, private) first, then unverified. Array.sort is stable, so each group keeps Google's distance order.
  const courses = open
    .map((p) => ({
      id: p.id,
      name: p.displayName?.text ?? "Golf course",
      address: p.formattedAddress ?? null,
      latitude: p.location.latitude,
      longitude: p.location.longitude,
      rating: p.rating ?? null,
      ratingCount: p.userRatingCount ?? 0,
      access: accessById.get(p.id) ?? "unknown",
    }))
    .sort((a, b) => ACCESS_ORDER[a.access] - ACCESS_ORDER[b.access]);

  return json({ courses });
});
