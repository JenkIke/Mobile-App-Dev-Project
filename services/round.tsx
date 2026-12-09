// round.tsx — the round being played: which course, and the shots marked on each hole.
// Kept in memory while playing; Finish round saves it with useRounds (services/rounds.tsx).
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { HolesPlayed, HoleScore, Round as SavedRound } from "@/types/round";
import { todayISO } from "@/utils/date";
import { pathYards, type LatLng } from "@/utils/distance";
import {
  courseHoleData,
  courseLayout,
  isOnGreen,
  playedLayout,
  TEST_COURSE_ID,
  type CourseLayout,
  type Hole,
} from "./courseHoles";
import { newRoundId } from "./rounds";

export type Shot = LatLng & {
  /** GPS accuracy in metres when the shot was marked */
  accuracy: number | null;
  time: number;
  /** The stroke from here went in (tapped "In the hole"); always the hole's last shot */
  holed?: boolean;
  /** Club hit from here (a club id from services/clubs.ts), when the golfer has a bag */
  clubId?: string;
};

/** true once the golfer tapped "In the hole" on this hole */
export const isHoled = (shots: Shot[] | undefined) => !!shots?.[shots.length - 1]?.holed;

/**
 * Putts and green in regulation from the marked shots, once the hole is finished. Each shot is
 * where a stroke was played from, so shots on the green are putts, and the green was reached in
 * regulation when the first shot from it came within par - 2 strokes (or the ball went in by then).
 */
export function holeStats(hole: Hole, shots: Shot[]): { putts: number; gir: boolean } | null {
  if (!isHoled(shots) || hole.par == null) return null;
  const putts = shots.filter((s) => isOnGreen(s, hole)).length;
  const firstOnGreen = shots.findIndex((s) => isOnGreen(s, hole));
  const reached = firstOnGreen === -1 ? shots.length : firstOnGreen;
  return { putts, gir: reached <= hole.par - 2 };
}

type Round = {
  course: CourseLayout | null;
  /** Shots per hole number, in the order they were marked */
  shots: Record<number, Shot[]>;
  /** Returns false when the course has no hole data. `holes` picks one nine of an 18-hole course. */
  start: (placeId: string, layoutIndex?: number, holes?: HolesPlayed) => boolean;
  /** Starts a round on a course built in the app (the test course) */
  startCourse: (layout: CourseLayout) => void;
  /** Moves a hole's pin (and its green with it). Used on the test course. */
  movePin: (hole: number, pin: LatLng) => void;
  /** Holes the golfer picked up on (an X) instead of holing out */
  pickedUp: Record<number, boolean>;
  /**
   * Fairway hit off the tee, answered on a finished par 4 or 5 (there are no fairway outlines
   * in the course data to work it out from). Missing = not answered.
   */
  fairways: Record<number, boolean>;
  /** Records the fairway answer for a hole; null clears it */
  setFairway: (hole: number, hit: boolean | null) => void;
  markShot: (hole: number, shot: Shot) => void;
  /** Takes back the last shot, or the X when the hole was picked up */
  undoShot: (hole: number) => void;
  /** Gives up on the hole: it scores an X and the golfer can move on */
  pickUp: (hole: number) => void;
  /**
   * Testing only: a pretend position used instead of GPS (null = use the real GPS). Kept for the
   * whole round, so moving to the next hole keeps you where you were.
   */
  simulated: LatLng | null;
  setSimulated: (position: LatLng | null) => void;
  end: () => void;
};

const RoundContext = createContext<Round | null>(null);

export function RoundProvider({ children }: { children: ReactNode }) {
  const [course, setCourse] = useState<CourseLayout | null>(null);
  const [shots, setShots] = useState<Record<number, Shot[]>>({});
  const [pickedUp, setPickedUp] = useState<Record<number, boolean>>({});
  const [fairways, setFairways] = useState<Record<number, boolean>>({});
  const [simulated, setSimulated] = useState<LatLng | null>(null);

  const value = useMemo<Round>(
    () => ({
      course,
      shots,
      pickedUp,
      fairways,
      simulated,
      setSimulated,
      start: (placeId, layoutIndex = 0, holes = "18") => {
        const layout = courseLayout(placeId, layoutIndex);
        if (!layout) return false;
        setCourse(playedLayout(layout, holes));
        setShots({});
        setPickedUp({});
        setFairways({});
        return true;
      },
      startCourse: (layout) => {
        setCourse(layout);
        setShots({});
        setPickedUp({});
        setFairways({});
      },
      movePin: (number, pin) =>
        setCourse((current) => {
          if (!current) return current;
          return {
            ...current,
            holes: current.holes.map((h) => {
              if (h.number !== number) return h;
              const dLat = pin.latitude - h.pin.latitude;
              const dLng = pin.longitude - h.pin.longitude;
              return {
                ...h,
                pin,
                path: [...h.path.slice(0, -1), pin],
                green:
                  h.green?.map((p) => ({
                    latitude: p.latitude + dLat,
                    longitude: p.longitude + dLng,
                  })) ?? null,
              };
            }),
          };
        }),
      markShot: (hole, shot) =>
        setShots((current) => ({ ...current, [hole]: [...(current[hole] ?? []), shot] })),
      undoShot: (hole) => {
        if (pickedUp[hole]) {
          setPickedUp((current) => ({ ...current, [hole]: false }));
          return;
        }
        setShots((current) => ({ ...current, [hole]: (current[hole] ?? []).slice(0, -1) }));
      },
      pickUp: (hole) => setPickedUp((current) => ({ ...current, [hole]: true })),
      setFairway: (hole, hit) =>
        setFairways((current) => {
          const next = { ...current };
          if (hit === null) delete next[hole];
          else next[hole] = hit;
          return next;
        }),
      end: () => {
        setCourse(null);
        setShots({});
        setPickedUp({});
        setFairways({});
        setSimulated(null);
      },
    }),
    [course, shots, pickedUp, fairways, simulated],
  );

  return <RoundContext.Provider value={value}>{children}</RoundContext.Provider>;
}

export function useRound(): Round {
  const round = useContext(RoundContext);
  if (!round) throw new Error("useRound must be used inside <RoundProvider>");
  return round;
}

const point = ({ latitude, longitude }: LatLng) => ({ latitude, longitude });

/** Total shots marked in the round */
export const shotCount = (shots: Record<number, Shot[]>) =>
  Object.values(shots).reduce((sum, s) => sum + s.length, 0);

/**
 * The round as a saved round for Stats. Every Mark Shot is one stroke, so a hole's score is the
 * number of shots marked on it; holes with none are left unscored. Putts and greens in
 * regulation are filled in for holes finished with "In the hole". Fairways come from the golfer's
 * Yes / No answer on par 4s and 5s (unanswered holes stay null and can be set with Edit Scores).
 *
 * Picked-up holes (an X) count as a double bogey, or one more than the shots marked if that's
 * higher, so the round still adds up; they're flagged so the scorecard can show the X.
 */
export function toSavedRound(
  course: CourseLayout,
  shots: Record<number, Shot[]>,
  pickedUp: Record<number, boolean> = {},
  fairways: Record<number, boolean> = {},
): SavedRound {
  const now = new Date().toISOString();
  const several = (courseHoleData(course.placeId)?.layouts.length ?? 0) > 1;
  const holes: HoleScore[] = course.holes.map((h) => {
    const marked = shots[h.number]?.length ?? 0;
    const holeShots = shots[h.number] ?? [];
    const stats = holeStats(h, holeShots);
    const x = !!pickedUp[h.number] && !isHoled(holeShots);
    return {
      number: h.number,
      par: h.par ?? 4,
      yards: pathYards(h.path),
      strokes: x ? Math.max(marked + 1, (h.par ?? 4) + 2) : marked > 0 ? marked : null,
      ...(x && { pickedUp: true }),
      putts: stats?.putts ?? null,
      fairwayHit: (h.par ?? 4) >= 4 ? (fairways[h.number] ?? null) : null,
      gir: stats?.gir ?? null,
      track: holeShots.length
        ? {
            tee: point(h.tee),
            pin: point(h.pin),
            green: h.green?.map(point) ?? null,
            shots: holeShots.map((s) => ({
              ...point(s),
              putt: isOnGreen(s, h),
              holed: !!s.holed,
              ...(s.clubId && { clubId: s.clubId }),
            })),
          }
        : undefined,
    };
  });
  return {
    id: newRoundId(),
    courseName: several ? `${course.courseName} (${course.name})` : course.courseName,
    courseId: course.placeId === TEST_COURSE_ID ? null : course.placeId,
    playedOn: todayISO(),
    holesPlayed:
      course.holes.length > 9 ? "18" : course.holes[0]?.number >= 10 ? "back9" : "front9",
    tees: null,
    holes,
    createdAt: now,
    updatedAt: now,
  };
}
