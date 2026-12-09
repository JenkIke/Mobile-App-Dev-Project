// helpers.ts — small builders for test rounds, so each test only spells out what it checks.
import type { HoleScore, HoleTrack, Round } from "@/types/round";
import { offset, type LatLng } from "@/utils/distance";

/** A tee in Calgary; test points are laid out due north of it */
export const TEE: LatLng = { latitude: 51.0, longitude: -114.0 };

/** The point `meters` north of the tee */
export const north = (meters: number): LatLng => offset(TEE, 0, meters);

type Shot = HoleTrack["shots"][number];

/** A marked shot `meters` north of the tee */
export function shot(meters: number, extra: Partial<Shot> = {}): Shot {
  return { ...north(meters), putt: false, holed: false, ...extra };
}

export function hole(number: number, fields: Partial<HoleScore> = {}): HoleScore {
  return {
    number,
    par: 4,
    yards: null,
    strokes: null,
    putts: null,
    fairwayHit: null,
    gir: null,
    ...fields,
  };
}

/** A tracked hole with its pin 300 m north of the tee */
export function trackedHole(number: number, shots: Shot[]): HoleScore {
  return hole(number, {
    strokes: shots.length,
    track: { tee: TEE, pin: north(300), green: null, shots },
  });
}

export function round(fields: Partial<Round> = {}): Round {
  return {
    id: "r1",
    courseName: "Test Golf Club",
    courseId: null,
    playedOn: "2025-11-01",
    holesPlayed: "front9",
    tees: null,
    holes: [],
    createdAt: "2025-11-01T12:00:00Z",
    updatedAt: "2025-11-01T12:00:00Z",
    ...fields,
  };
}
