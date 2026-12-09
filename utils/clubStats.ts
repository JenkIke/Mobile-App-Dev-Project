// clubStats.ts — how far the golfer really hits each club, from the shots marked with GPS during
// rounds. A shot's distance is from where it was played to where the next one was played from
// (or to the pin when it went in). GPS measures the whole distance, roll included, so this is a
// total distance, not carry. Pure functions: no React, no storage.
import type { Round } from "@/types/round";
import { yardsBetween } from "./distance";
import { byNewest } from "./scoring";

/** How many recent rounds the averages look at */
export const CLUB_STATS_ROUNDS = 10;

/** A club needs this many measured shots before the caddie trusts its average */
export const MIN_MEASURED_SHOTS = 3;

export type ClubDistance = {
  /** Average distance in yards (whole number) */
  avgYds: number;
  /** Shots the average is based on */
  shots: number;
};

/**
 * Average measured distance per club id, from the most recent rounds that were played with GPS
 * tracking. Putts, shots without a club, and the last shot of a hole that was picked up (nothing
 * to measure to) are left out.
 */
export function clubDistances(
  rounds: Round[],
  maxRounds = CLUB_STATS_ROUNDS,
): Record<string, ClubDistance> {
  const tracked = [...rounds]
    .sort(byNewest)
    .filter((r) => r.holes.some((h) => h.track?.shots.some((s) => s.clubId)))
    .slice(0, maxRounds);

  const totals: Record<string, { yards: number; shots: number }> = {};
  for (const round of tracked) {
    for (const hole of round.holes) {
      const track = hole.track;
      if (!track) continue;
      track.shots.forEach((shot, i) => {
        if (!shot.clubId || shot.putt) return;
        const to = shot.holed ? track.pin : track.shots[i + 1];
        if (!to) return;
        const total = (totals[shot.clubId] ??= { yards: 0, shots: 0 });
        total.yards += yardsBetween(shot, to);
        total.shots += 1;
      });
    }
  }

  const averages: Record<string, ClubDistance> = {};
  for (const [clubId, { yards, shots }] of Object.entries(totals)) {
    averages[clubId] = { avgYds: Math.round(yards / shots), shots };
  }
  return averages;
}
