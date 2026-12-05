// clubs — every club a golfer can put in their bag, in bag order (longest to shortest).

export type ClubCategory = "driver" | "wood" | "hybrid" | "iron" | "wedge" | "putter";

export type Club = {
  /** club id, ready for the database */
  id: string;
  name: string;
  category: ClubCategory;
  /** usual golf club loft range in degrees, lowest to highest */
  loft: { min: number; max: number };
};

/** golf rules: player can only have 14 clubs in the bag at a time */
export const MAX_CLUBS = 14;

export const CATEGORY_LABEL: Record<ClubCategory, string> = {
  driver: "Driver",
  wood: "Fairway woods",
  hybrid: "Hybrids",
  iron: "Irons",
  wedge: "Wedges",
  putter: "Putter",
};

export const CATEGORIES: ClubCategory[] = ["driver", "wood", "hybrid", "iron", "wedge", "putter"];

export const CLUBS: Club[] = [
  { id: "driver", name: "Driver", category: "driver", loft: { min: 8.5, max: 12 } },

  { id: "3w", name: "3 Wood", category: "wood", loft: { min: 13, max: 16.5 } },
  { id: "4w", name: "4 Wood", category: "wood", loft: { min: 16.5, max: 18 } },
  { id: "5w", name: "5 Wood", category: "wood", loft: { min: 18, max: 21 } },
  { id: "7w", name: "7 Wood", category: "wood", loft: { min: 21, max: 24 } },
  { id: "9w", name: "9 Wood", category: "wood", loft: { min: 24, max: 27 } },
  { id: "11w", name: "11 Wood", category: "wood", loft: { min: 27, max: 30 } },

  { id: "2h", name: "2 Hybrid", category: "hybrid", loft: { min: 16, max: 18 } },
  { id: "3h", name: "3 Hybrid", category: "hybrid", loft: { min: 19, max: 21 } },
  { id: "4h", name: "4 Hybrid", category: "hybrid", loft: { min: 22, max: 25 } },
  { id: "5h", name: "5 Hybrid", category: "hybrid", loft: { min: 25, max: 28 } },
  { id: "6h", name: "6 Hybrid", category: "hybrid", loft: { min: 28, max: 31 } },
  { id: "7h", name: "7 Hybrid", category: "hybrid", loft: { min: 31, max: 34 } },

  { id: "1i", name: "1 Iron", category: "iron", loft: { min: 14, max: 17 } },
  { id: "2i", name: "2 Iron", category: "iron", loft: { min: 17, max: 20 } },
  { id: "3i", name: "3 Iron", category: "iron", loft: { min: 20, max: 23 } },
  { id: "4i", name: "4 Iron", category: "iron", loft: { min: 23, max: 27 } },
  { id: "5i", name: "5 Iron", category: "iron", loft: { min: 26, max: 30 } },
  { id: "6i", name: "6 Iron", category: "iron", loft: { min: 29, max: 33 } },
  { id: "7i", name: "7 Iron", category: "iron", loft: { min: 33, max: 37 } },
  { id: "8i", name: "8 Iron", category: "iron", loft: { min: 36, max: 40 } },
  { id: "9i", name: "9 Iron", category: "iron", loft: { min: 40, max: 44 } },

  { id: "pw", name: "PW", category: "wedge", loft: { min: 44, max: 48 } },
  { id: "gw", name: "GW", category: "wedge", loft: { min: 50, max: 54 } },
  { id: "sw", name: "SW", category: "wedge", loft: { min: 54, max: 58 } },
  { id: "lw", name: "LW", category: "wedge", loft: { min: 58, max: 64 } },

  { id: "putter", name: "Putter", category: "putter", loft: { min: 2, max: 4 } },
];

const ORDER = new Map(CLUBS.map((c, i) => [c.id, i]));

export function clubById(id: string): Club | undefined {
  return CLUBS[ORDER.get(id) ?? -1];
}

export function byBagOrder(a: { clubId: string }, b: { clubId: string }) {
  return (ORDER.get(a.clubId) ?? 999) - (ORDER.get(b.clubId) ?? 999);
}

export function formatLoft({ loft }: Club): string {
  return `${loft.min}°–${loft.max}°`;
}
