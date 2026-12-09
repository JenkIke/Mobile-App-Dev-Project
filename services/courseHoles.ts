// courseHoles.ts — hole layouts (tee, pin, hole line, green) for courses we can track a round on.
// The data comes from OpenStreetMap and is bundled with the app (assets/courses/course-holes.json)
// so it works on the course with no signal. To add courses, see scripts/fetch-course-holes.mjs.
import data from "@/assets/courses/course-holes.json";
import type { HolesPlayed } from "@/types/round";
import { distanceMeters, insidePolygon, offset, type LatLng } from "@/utils/distance";
import { HOLE_RANGE } from "@/utils/scoring";

type RawHole = {
  number: number;
  par: number | null;
  tee: number[];
  pin: number[];
  path: number[][];
  green: number[][] | null;
};

type RawCourse = {
  name: string;
  overpassTurbo: string;
  layouts: { name: string; holes: RawHole[] }[];
};

export type Hole = {
  number: number;
  par: number | null;
  tee: LatLng;
  pin: LatLng;
  /** Line from the tee to the green, along the fairway (doglegs bend) */
  path: LatLng[];
  /** Outline of the green, when mapped */
  green: LatLng[] | null;
};

/** One course you can play, e.g. "18 holes" or "Par 3 (9 holes)" at the same place */
export type CourseLayout = {
  /** Google place id, the same id the Play tab uses */
  placeId: string;
  courseName: string;
  /** e.g. "18 holes" */
  name: string;
  holes: Hole[];
};

export type CourseHoleData = {
  placeId: string;
  name: string;
  /** Opens this course's data on the Overpass Turbo map (https://overpass-turbo.eu) */
  overpassTurbo: string;
  layouts: CourseLayout[];
};

/** Shown on every map that draws this data (required by the OpenStreetMap licence) */
export const MAP_ATTRIBUTION = data.attribution;

const toLatLng = ([latitude, longitude]: number[]): LatLng => ({ latitude, longitude });

const toHole = (h: RawHole): Hole => ({
  number: h.number,
  par: h.par,
  tee: toLatLng(h.tee),
  pin: toLatLng(h.pin),
  path: h.path.map(toLatLng),
  green: h.green ? h.green.map(toLatLng) : null,
});

const courses = new Map<string, CourseHoleData>(
  Object.entries(data.courses as Record<string, RawCourse>).map(([placeId, course]) => [
    placeId,
    {
      placeId,
      name: course.name,
      overpassTurbo: course.overpassTurbo,
      layouts: course.layouts.map((layout) => ({
        placeId,
        courseName: course.name,
        name: layout.name,
        holes: layout.holes.map(toHole),
      })),
    },
  ]),
);

/** How many courses a round can be tracked on (shown on the Play tab) */
export const TRACKED_COURSE_COUNT = courses.size;

/** true when we have hole layouts, so a round can be started on this course */
export const hasHoleData = (placeId: string) => courses.has(placeId);

export const courseHoleData = (placeId: string): CourseHoleData | null =>
  courses.get(placeId) ?? null;

export const courseLayout = (placeId: string, layoutIndex = 0): CourseLayout | null =>
  courses.get(placeId)?.layouts[layoutIndex] ?? null;

/** The middle of a course: the average of every tee and pin on its first layout */
function courseCentre(course: CourseHoleData): LatLng {
  const points = course.layouts[0].holes.flatMap((h) => [h.tee, h.pin]);
  return {
    latitude: points.reduce((sum, p) => sum + p.latitude, 0) / points.length,
    longitude: points.reduce((sum, p) => sum + p.longitude, 0) / points.length,
  };
}

/** The closest course a round can be tracked on, within `maxMeters` of `from` (Home uses it) */
export function nearestTrackedCourse(
  from: LatLng,
  maxMeters: number,
): { placeId: string; name: string; meters: number } | null {
  let nearest: { placeId: string; name: string; meters: number } | null = null;
  for (const course of courses.values()) {
    const meters = distanceMeters(from, courseCentre(course));
    if (meters <= maxMeters && (!nearest || meters < nearest.meters)) {
      nearest = { placeId: course.placeId, name: course.name, meters };
    }
  }
  return nearest;
}

/** The layout cut down to the holes being played: all of them, or one nine of an 18-hole course */
export function playedLayout(layout: CourseLayout, holesPlayed: HolesPlayed): CourseLayout {
  if (holesPlayed === "18" || layout.holes.length !== 18) return layout;
  const [first, last] = HOLE_RANGE[holesPlayed];
  return { ...layout, holes: layout.holes.filter((h) => h.number >= first && h.number <= last) };
}

/** Without a mapped green, this close to the pin counts as on the green */
const NEAR_PIN_M = 10;

/** true when the point is on the hole's green (or close to the pin when the green isn't mapped) */
export function isOnGreen(point: LatLng, hole: Hole): boolean {
  if (distanceMeters(point, hole.pin) <= NEAR_PIN_M) return true;
  return !!hole.green && insidePolygon(point, hole.green);
}

/** A corner this far off the straight line (metres) counts as a dogleg */
const BEND_M = 20;
/** A corner closer than this to the ball has been reached already */
const AT_BEND_M = 25;

/** Local flat x/y in metres around `origin` (plenty accurate across one hole) */
function flat(origin: LatLng, p: LatLng) {
  const x = (p.longitude - origin.longitude) * 111_320 * Math.cos((origin.latitude * Math.PI) / 180);
  const y = (p.latitude - origin.latitude) * 110_540;
  return { x, y };
}

/** Metres from p to the segment a-b */
function toSegment(p: LatLng, a: LatLng, b: LatLng) {
  const B = flat(a, b);
  const P = flat(a, p);
  const len2 = B.x * B.x + B.y * B.y;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (P.x * B.x + P.y * B.y) / len2));
  return Math.hypot(P.x - t * B.x, P.y - t * B.y);
}

/**
 * The way to the pin from `from`, following the line of the hole: [from, pin] when the pin is
 * straight ahead, or [from, corner, ..., pin] when a dogleg is still to come. Corners already
 * passed, or so slight the straight line barely misses them, are left out.
 */
export function routeToPin(from: LatLng, hole: Hole): LatLng[] {
  const path = [...hole.path.slice(0, -1), hole.pin];
  // Which leg of the hole the ball is on
  let leg = 0;
  for (let i = 1; i < path.length - 1; i++) {
    if (toSegment(from, path[i], path[i + 1]) < toSegment(from, path[leg], path[leg + 1])) leg = i;
  }
  let route = [from, ...path.slice(leg + 1)];
  while (route.length > 2 && distanceMeters(from, route[1]) < AT_BEND_M) {
    route = [from, ...route.slice(2)];
  }
  // Drop corners the straight line passes close to
  let changed = true;
  while (changed && route.length > 2) {
    changed = false;
    for (let i = 1; i < route.length - 1; i++) {
      if (toSegment(route[i], route[i - 1], route[i + 1]) < BEND_M) {
        route = [...route.slice(0, i), ...route.slice(i + 1)];
        changed = true;
        break;
      }
    }
  }
  return route;
}

// ---------- Test course, for trying hole tracking away from a golf course ----------

export const TEST_COURSE_ID = "test";

/** Each hole starts at the last pin, so the three make a loop back near where you started */
const TEST_HOLES = [
  { bearing: 0, meters: 30 },
  { bearing: 120, meters: 40 },
  { bearing: 240, meters: 40 },
];
const TEST_GREEN_M = 6;

/** A round green, so Front / Center / Back distances work on the test course too */
export const roundGreen = (pin: LatLng): LatLng[] =>
  Array.from({ length: 12 }, (_, i) => offset(pin, i * 30, TEST_GREEN_M));

/** Three short par-3 holes starting where the golfer is standing */
export function testCourse(at: LatLng): CourseLayout {
  let tee = at;
  const holes = TEST_HOLES.map(({ bearing, meters }, i) => {
    const pin = offset(tee, bearing, meters);
    const hole: Hole = {
      number: i + 1,
      par: 3,
      tee,
      pin,
      path: [tee, pin],
      green: roundGreen(pin),
    };
    tee = pin;
    return hole;
  });
  return { placeId: TEST_COURSE_ID, courseName: "Test course", name: "3 holes", holes };
}
