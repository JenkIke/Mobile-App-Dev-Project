// scoring.ts — score maths for one round (totals, to par, fairways, greens, best hole) and across
// rounds (averages, trends, caddie insights). Pure functions: no React, no storage.
import type { DistanceUnit } from "@/types/profile";
import type { HolesPlayed, HoleScore, Round } from "@/types/round";
import { daysBetween, formatDayDate, todayISO } from "./date";
import { formatYards, fromYards } from "./distance";

// ---------- Holes ----------

/** First and last hole number for each choice */
export const HOLE_RANGE: Record<HolesPlayed, [number, number]> = {
  "18": [1, 18],
  front9: [1, 9],
  back9: [10, 18],
};

export function holesLabel(holesPlayed: HolesPlayed): string {
  return holesPlayed === "18" ? "18 holes" : holesPlayed === "front9" ? "Front 9" : "Back 9";
}

type ScoredHole = HoleScore & { strokes: number };

const isScored = (hole: HoleScore): hole is ScoredHole => hole.strokes !== null;

export function scoredHoles(holes: HoleScore[]): ScoredHole[] {
  return holes.filter(isScored);
}

/** Every hole played has a score */
export function isComplete(round: Round): boolean {
  return round.holes.length > 0 && round.holes.every(isScored);
}

/** "18 holes", "Front 9", or "18 holes · thru 12" for a round that wasn't finished */
export function roundDetail(round: Round): string {
  const label = holesLabel(round.holesPlayed);
  return isComplete(round) ? label : `${label} · thru ${scoredHoles(round.holes).length}`;
}

/** The front and back nines of a round, leaving out a nine that wasn't played */
export function nines(holes: HoleScore[]): { label: string; holes: HoleScore[] }[] {
  return [
    { label: "Front 9", holes: holes.filter((h) => h.number <= 9) },
    { label: "Back 9", holes: holes.filter((h) => h.number >= 10) },
  ].filter((n) => n.holes.length > 0);
}

// ---------- One round ----------

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

/** Strokes on the holes that have been scored */
export function totalStrokes(holes: HoleScore[]): number {
  return sum(scoredHoles(holes).map((h) => h.strokes));
}

/** Par of every hole in the list */
export function totalPar(holes: HoleScore[]): number {
  return sum(holes.map((h) => h.par));
}

/** Strokes minus par, counting only holes that have been scored ("Thru 7: +3") */
export function toPar(holes: HoleScore[]): number {
  const scored = scoredHoles(holes);
  return totalStrokes(scored) - totalPar(scored);
}

/** "E", "+14", "-2" */
export function formatToPar(diff: number): string {
  if (diff === 0) return "E";
  return diff > 0 ? `+${diff}` : `-${Math.abs(diff)}`;
}

/** Total putts, or null when no hole has putts recorded */
export function totalPutts(holes: HoleScore[]): number | null {
  const recorded = holes.filter((h) => h.putts !== null);
  return recorded.length ? sum(recorded.map((h) => h.putts ?? 0)) : null;
}

export function threePutts(holes: HoleScore[]): number {
  return holes.filter((h) => (h.putts ?? 0) >= 3).length;
}

/** Hits out of chances. `of` counts only holes where it was recorded. */
export type Ratio = { hit: number; of: number };

/** Fairways hit, on par 4s and 5s only */
export function fairways(holes: HoleScore[]): Ratio {
  const chances = holes.filter((h) => h.par >= 4 && h.fairwayHit !== null);
  return { hit: chances.filter((h) => h.fairwayHit).length, of: chances.length };
}

/** Greens in regulation */
export function greens(holes: HoleScore[]): Ratio {
  const chances = holes.filter((h) => h.gir !== null);
  return { hit: chances.filter((h) => h.gir).length, of: chances.length };
}

/** "9/14", or "–" when nothing was recorded */
export function formatRatio({ hit, of }: Ratio): string {
  return of ? `${hit}/${of}` : "–";
}

const NAMES: Record<number, string> = {
  [-3]: "Albatross",
  [-2]: "Eagle",
  [-1]: "Birdie",
  0: "Par",
  1: "Bogey",
  2: "Double",
  3: "Triple",
};

/** "Birdie", "Bogey", "+4" … */
export function scoreName(strokes: number, par: number): string {
  if (strokes === 1) return "Ace";
  const diff = strokes - par;
  return NAMES[diff] ?? (diff > 0 ? `+${diff}` : "Albatross");
}

/** Lowest score against par (the earliest hole wins a tie). null when nothing is scored. */
export function bestHole(holes: HoleScore[]): { hole: HoleScore; name: string } | null {
  let best: ScoredHole | null = null;
  for (const hole of scoredHoles(holes)) {
    if (!best || hole.strokes - hole.par < best.strokes - best.par) best = hole;
  }
  return best ? { hole: best, name: scoreName(best.strokes, best.par) } : null;
}

// ---------- Across rounds ----------

/** Newest first: by date played, then by when it was saved */
export function byNewest(a: Round, b: Round): number {
  return b.playedOn.localeCompare(a.playedOn) || b.createdAt.localeCompare(a.createdAt);
}

const average = (values: number[]) => (values.length ? sum(values) / values.length : null);

export type StatsSummary = {
  /** Score stats compare like with like: 18-hole rounds, or 9-hole rounds if no 18s are saved */
  holes: 9 | 18;
  /** The rounds the stats use, oldest first (at most `limit`) */
  rounds: Round[];
  avgScore: number | null;
  bestScore: number | null;
  /** Per round, over rounds with putts recorded on every hole */
  avgPutts: number | null;
  /** Average putts per hole, over every hole with putts recorded */
  puttsPerHole: number | null;
  /** Share of holes with three putts or more (0–100) */
  threePuttPct: number | null;
  fairwayPct: number | null;
  girPct: number | null;
  /** Average score in the last 30 days minus the 30 days before. Negative = better. */
  monthChange: number | null;
};

const pct = ({ hit, of }: Ratio) => (of ? (hit / of) * 100 : null);

export function summarizeRounds(all: Round[], limit = 10): StatsSummary {
  const complete = all.filter(isComplete);
  const eighteens = complete.filter((r) => r.holesPlayed === "18");
  const holes = eighteens.length || !complete.length ? 18 : 9;
  const basis = (eighteens.length ? eighteens : complete).sort(byNewest);
  const rounds = basis.slice(0, limit).reverse();

  const scores = rounds.map((r) => totalStrokes(r.holes));
  const allHoles = rounds.flatMap((r) => r.holes);
  const puttHoles = allHoles.filter((h) => h.putts !== null);
  const fullPuttRounds = rounds.filter((r) => r.holes.every((h) => h.putts !== null));

  // Month-on-month uses every comparable round, not just the last 10
  const today = todayISO();
  const ago = (r: Round) => daysBetween(r.playedOn, today);
  const thisMonth = average(basis.filter((r) => ago(r) < 30).map((r) => totalStrokes(r.holes)));
  const lastMonth = average(
    basis.filter((r) => ago(r) >= 30 && ago(r) < 60).map((r) => totalStrokes(r.holes)),
  );

  return {
    holes,
    rounds,
    avgScore: average(scores),
    bestScore: scores.length ? Math.min(...scores) : null,
    avgPutts: average(fullPuttRounds.map((r) => totalPutts(r.holes) ?? 0)),
    puttsPerHole: average(puttHoles.map((h) => h.putts ?? 0)),
    threePuttPct: puttHoles.length ? (threePutts(puttHoles) / puttHoles.length) * 100 : null,
    fairwayPct: pct(fairways(allHoles)),
    girPct: pct(greens(allHoles)),
    monthChange: thisMonth !== null && lastMonth !== null ? thisMonth - lastMonth : null,
  };
}

/** One decimal place, dropping ".0": 88.4, 32, 1.9 */
export function formatNumber(value: number | null, decimals = 1): string {
  if (value === null) return "–";
  const factor = 10 ** decimals;
  return String(Math.round(value * factor) / factor);
}

// ---------- Sharing ----------

/**
 * The round as a short message for the phone's share sheet, e.g.
 * "TeeMetric: 86 (+14) at Pine Ridge Golf Club, Sat, Nov 1, 18 holes.
 *  Fairways 9/14 · Greens 7/18 · Putts 31 · Best hole: Birdie #12"
 * Stats that weren't recorded are left out.
 */
export function shareText(round: Round): string {
  const holes = round.holes;
  const scored = scoredHoles(holes);
  const thru = isComplete(round) || scored.length === 0 ? "" : ` (thru ${scored.length})`;
  const headline =
    `TeeMetric: ${totalStrokes(holes)} (${formatToPar(toPar(holes))})${thru} at ` +
    `${round.courseName}, ${formatDayDate(round.playedOn)}, ${holesLabel(round.holesPlayed)}.`;
  const fw = fairways(holes);
  const gir = greens(holes);
  const putts = totalPutts(holes);
  const best = bestHole(holes);
  const details = [
    fw.of > 0 && `Fairways ${formatRatio(fw)}`,
    gir.of > 0 && `Greens ${formatRatio(gir)}`,
    putts !== null && `Putts ${putts}`,
    best && `Best hole: ${best.name} #${best.hole.number}`,
  ].filter(Boolean);
  return details.length
    ? `${headline}
${details.join(" · ")}`
    : headline;
}

// ---------- Caddie insights (rule-based, from the golfer's own rounds; no AI) ----------

/** What to practise for the par type that costs the most, with distances in the golfer's unit */
function parTip(par: number, unit: DistanceUnit): string {
  if (par === 3)
    return `Practise approach shots from ${fromYards(120, unit)}–${formatYards(180, unit)} this week.`;
  if (par === 4) return "Work on keeping your tee shot in play.";
  return "Plan your lay-up so you leave a full wedge in.";
}

/** The par type (3, 4 or 5) with the highest average score over par, with at least `minHoles` */
function worstParType(holes: HoleScore[], minHoles: number) {
  let worst: { par: number; overPar: number } | null = null;
  for (const par of [3, 4, 5]) {
    const scored = scoredHoles(holes.filter((h) => h.par === par));
    if (scored.length < minHoles) continue;
    const overPar = sum(scored.map((h) => h.strokes - h.par)) / scored.length;
    if (!worst || overPar > worst.overPar) worst = { par, overPar };
  }
  return worst && worst.overPar > 0 ? worst : null;
}

/** A tip for the Stats screen from the golfer's recent rounds. null when there's too little data. */
export function statsInsight(all: Round[], unit: DistanceUnit = "yards"): string | null {
  const recent = all.filter(isComplete).sort(byNewest).slice(0, 10);
  const holes = recent.flatMap((r) => r.holes);
  if (holes.length < 9) return null;

  const puttHoles = holes.filter((h) => h.putts !== null);
  const threePuttRate = puttHoles.length >= 9 ? threePutts(puttHoles) / puttHoles.length : 0;
  if (threePuttRate >= 0.15) {
    return `You three-putt on ${Math.round(threePuttRate * 100)}% of holes. Spend time on lag putts from ${unit === "yards" ? "30 feet" : "9 metres"} to cut them down.`;
  }

  const worst = worstParType(holes, 3);
  if (worst) {
    return `Par ${worst.par}s cost you the most strokes: ${formatNumber(worst.overPar)} over par a hole on average. ${parTip(worst.par, unit)}`;
  }

  const fw = fairways(holes);
  if (fw.of >= 10 && fw.hit / fw.of < 0.4) {
    return `You're hitting ${Math.round((fw.hit / fw.of) * 100)}% of fairways. Try a club you control better off the tee.`;
  }
  return "You're scoring at or under par on every hole type. Keep doing what you're doing!";
}

/** A tip for the Round Summary from this round alone. null when there's too little data. */
export function roundInsight(round: Round, unit: DistanceUnit = "yards"): string | null {
  const holes = scoredHoles(round.holes);
  if (holes.length < 3) return null;

  const threes = threePutts(holes);
  if (threes >= 3) {
    return `You had ${threes} three-putts. Better lag putting would have saved ${threes} strokes.`;
  }

  const fw = fairways(holes);
  if (fw.of >= 5 && fw.hit / fw.of < 0.4) {
    return `You hit ${fw.hit} of ${fw.of} fairways. Finding more fairways would set up easier approaches.`;
  }

  const worst = worstParType(holes, 2);
  if (worst) {
    return `Par ${worst.par}s were the toughest today at ${formatNumber(worst.overPar)} over par a hole. ${parTip(worst.par, unit)}`;
  }
  return toPar(holes) <= 0 ? "Par or better. Great round!" : null;
}
