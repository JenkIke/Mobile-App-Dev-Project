// round.ts — a saved round of golf and its holes. Stored on the phone by services/rounds.tsx.

/** Which holes were played: all 18, or one nine */
export type HolesPlayed = "18" | "front9" | "back9";

export type HoleScore = {
  /** 1–18 */
  number: number;
  /** 3, 4 or 5 (entered by hand until course data is available) */
  par: number;
  /** Optional, entered by hand */
  yards: number | null;
  /** null = hole not scored yet */
  strokes: number | null;
  /** null = not recorded */
  putts: number | null;
  /** null = not recorded. Always null on par 3s (no fairway to hit). */
  fairwayHit: boolean | null;
  /** Green in regulation. null = not recorded. */
  gir: boolean | null;
  /** The golfer picked up (an X) instead of holing out; strokes holds what it counts as */
  pickedUp?: boolean;
  /** Where each shot was played from, when the hole was played with GPS tracking */
  track?: HoleTrack;
};

export type TrackPoint = { latitude: number; longitude: number };

/** A hole played with Mark Shot: the hole's tee, pin and green, and every shot in order */
export type HoleTrack = {
  tee: TrackPoint;
  pin: TrackPoint;
  green: TrackPoint[] | null;
  shots: (TrackPoint & {
    /** Played from on the green */
    putt: boolean;
    /** This one went in */
    holed: boolean;
    /** Club hit from here (a club id from services/clubs.ts); missing on older rounds */
    clubId?: string;
  })[];
};

export type Round = {
  id: string;
  courseName: string;
  /** Google place id when the course came from the Play tab, otherwise null */
  courseId: string | null;
  /** Local calendar date, YYYY-MM-DD */
  playedOn: string;
  holesPlayed: HolesPlayed;
  /** e.g. "Blue". null when not chosen. */
  tees: string | null;
  /** Only the holes that were played, in order */
  holes: HoleScore[];
  /** ISO timestamps */
  createdAt: string;
  updatedAt: string;
};
