// clubSuggestion.ts — which club to hit for a distance to the pin. Uses the carry distances the
// golfer entered in My Bag; clubs without one fall back to typical amateur carry distances.
import type { BagClub } from "@/services/bag";
import { clubById } from "@/services/clubs";
import type { DistanceUnit } from "@/types/profile";
import { formatYards } from "@/utils/distance";

/** Typical amateur carry distances in yards, for clubs without one in My Bag */
const TYPICAL_CARRY: Record<string, number> = {
  driver: 230,
  "3w": 210,
  "4w": 200,
  "5w": 195,
  "7w": 185,
  "9w": 175,
  "11w": 165,
  "2h": 200,
  "3h": 190,
  "4h": 180,
  "5h": 170,
  "6h": 160,
  "7h": 150,
  "1i": 210,
  "2i": 195,
  "3i": 185,
  "4i": 175,
  "5i": 165,
  "6i": 155,
  "7i": 145,
  "8i": 135,
  "9i": 125,
  pw: 110,
  gw: 95,
  sw: 80,
  lw: 60,
};

/** My Bag shows wedges short (PW, SW); the caddie spells them out */
const FULL_NAME: Record<string, string> = {
  pw: "Pitching Wedge",
  gw: "Gap Wedge",
  sw: "Sand Wedge",
  lw: "Lob Wedge",
};

/** Used when the bag is empty */
const DEFAULT_BAG = ["driver", "3w", "5h", "5i", "6i", "7i", "8i", "9i", "pw", "sw", "putter"];

/** Inside this distance the ball is on or next to the green */
const PUTT_YDS = 15;

export type ClubSuggestion = {
  /** Full name, e.g. "Sand Wedge" */
  name: string;
  /** Carry used for the choice, in yards; null for the putter */
  carryYds: number | null;
  /** true when the carry came from the golfer's own bag */
  fromBag: boolean;
};

export function suggestClub(distanceYds: number, bag: BagClub[]): ClubSuggestion {
  const clubs = bag.length > 0 ? bag : DEFAULT_BAG.map((clubId) => ({ clubId, carryYds: null }));

  if (distanceYds <= PUTT_YDS) {
    const putter = clubs.find((c) => c.clubId === "putter");
    if (putter || bag.length === 0) return { name: "Putter", carryYds: null, fromBag: !!putter };
  }

  const options = clubs
    .filter((c) => c.clubId !== "putter")
    .map((c) => ({
      name: FULL_NAME[c.clubId] ?? clubById(c.clubId)?.name ?? c.clubId,
      carry: c.carryYds ?? TYPICAL_CARRY[c.clubId],
      fromBag: c.carryYds != null,
    }))
    .filter((c): c is { name: string; carry: number; fromBag: boolean } => c.carry != null)
    .sort((a, b) => a.carry - b.carry);

  if (options.length === 0) return { name: "Putter", carryYds: null, fromBag: false };

  // The shortest club that still reaches; if nothing reaches, the longest club
  const pick = options.find((c) => c.carry >= distanceYds) ?? options[options.length - 1];
  return { name: pick.name, carryYds: pick.carry, fromBag: pick.fromBag };
}

/** Over this many yards less than a full swing, the caddie says to swing softer */
const SOFT_SWING_YDS = 15;

/** Why the caddie picked this club, in a sentence or two, with distances in the golfer's unit */
export function explainSuggestion(
  s: ClubSuggestion,
  distanceYds: number,
  unit: DistanceUnit = "yards",
): string {
  const d = (yds: number) => formatYards(yds, unit);
  if (s.carryYds == null) {
    return `You're ${d(distanceYds)} from the pin, close enough to putt. If you're just off the green, a chip works too.`;
  }
  const carry = s.fromBag
    ? `Your ${s.name} carries ${d(s.carryYds)} (from My Bag)`
    : `A typical ${s.name} carries ${d(s.carryYds)}`;
  const why =
    s.carryYds >= distanceYds
      ? `, the shortest club that reaches ${d(distanceYds)}.`
      : `. Nothing in your bag reaches ${d(distanceYds)}, so this is your longest club.`;
  const soft =
    s.carryYds - distanceYds > SOFT_SWING_YDS
      ? ` That's ${d(s.carryYds - distanceYds)} more than you need, so take a shorter, softer swing.`
      : "";
  const tip = s.fromBag ? "" : " Add your own carry distances in My Bag for better picks.";
  return carry + why + soft + tip;
}
