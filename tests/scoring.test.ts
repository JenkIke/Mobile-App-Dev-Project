import { describe, expect, it } from "@jest/globals";
import {
  bestHole,
  fairways,
  formatNumber,
  formatRatio,
  formatToPar,
  greens,
  holesLabel,
  isComplete,
  nines,
  roundDetail,
  roundInsight,
  scoreName,
  shareText,
  summarizeRounds,
  toPar,
  totalPutts,
  totalStrokes,
} from "@/utils/scoring";
import { hole, round } from "./helpers";

describe("one round", () => {
  const holes = [
    hole(1, { par: 4, strokes: 5, putts: 2, fairwayHit: true, gir: false }),
    hole(2, { par: 3, strokes: 2, putts: 1, gir: true }),
    hole(3, { par: 5, strokes: null }),
  ];

  it("totals only scored holes, and to par only counts those holes", () => {
    expect(totalStrokes(holes)).toBe(7);
    expect(toPar(holes)).toBe(0);
    expect(totalPutts(holes)).toBe(3);
  });

  it("returns null putts when none were recorded", () => {
    expect(totalPutts([hole(1, { strokes: 4 })])).toBeNull();
  });

  it("formats score to par", () => {
    expect(formatToPar(0)).toBe("E");
    expect(formatToPar(14)).toBe("+14");
    expect(formatToPar(-2)).toBe("-2");
  });

  it("counts fairways on par 4s and 5s only", () => {
    const fw = fairways([...holes, hole(4, { par: 3, fairwayHit: true })]);
    expect(fw).toEqual({ hit: 1, of: 1 });
    expect(formatRatio(fw)).toBe("1/1");
    expect(formatRatio({ hit: 0, of: 0 })).toBe("–");
  });

  it("counts greens in regulation where recorded", () => {
    expect(greens(holes)).toEqual({ hit: 1, of: 2 });
  });

  it("knows when a round is finished", () => {
    expect(isComplete(round({ holes }))).toBe(false);
    expect(roundDetail(round({ holes }))).toBe("Front 9 · thru 2");
    expect(isComplete(round({ holes: holes.slice(0, 2) }))).toBe(true);
    expect(isComplete(round({ holes: [] }))).toBe(false);
  });

  it("names scores", () => {
    expect(scoreName(1, 3)).toBe("Ace");
    expect(scoreName(3, 4)).toBe("Birdie");
    expect(scoreName(4, 4)).toBe("Par");
    expect(scoreName(8, 4)).toBe("+4");
  });

  it("picks the best hole, earliest on a tie", () => {
    expect(bestHole(holes)?.hole.number).toBe(2);
    expect(bestHole(holes)?.name).toBe("Birdie");
    expect(bestHole([hole(1, { strokes: 4 }), hole(2, { strokes: 4 })])?.hole.number).toBe(1);
    expect(bestHole([hole(1)])).toBeNull();
  });

  it("splits the nines and leaves out one not played", () => {
    const back = [hole(10, { strokes: 4 }), hole(11, { strokes: 5 })];
    expect(nines(back).map((n) => n.label)).toEqual(["Back 9"]);
    expect(holesLabel("back9")).toBe("Back 9");
    expect(holesLabel("18")).toBe("18 holes");
  });
});

describe("across rounds", () => {
  const nine = (id: string, playedOn: string, strokes: number) =>
    round({
      id,
      playedOn,
      createdAt: playedOn,
      holes: Array.from({ length: 9 }, (_, i) =>
        hole(i + 1, { strokes: i === 0 ? strokes - 32 : 4, putts: 2 }),
      ),
    });

  it("averages complete rounds and ignores unfinished ones", () => {
    const s = summarizeRounds([
      nine("a", "2025-10-01", 40),
      nine("b", "2025-10-08", 44),
      round({ id: "c", holes: [hole(1, { strokes: 3 }), hole(2)] }),
    ]);
    expect(s.holes).toBe(9);
    expect(s.avgScore).toBe(42);
    expect(s.bestScore).toBe(40);
    expect(s.avgPutts).toBe(18);
  });

  it("uses at most the newest `limit` rounds", () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      nine(`r${i}`, `2025-10-${String(i + 1).padStart(2, "0")}`, 36 + i),
    );
    const s = summarizeRounds(many, 10);
    expect(s.rounds).toHaveLength(10);
    expect(s.bestScore).toBe(38);
  });

  it("formats numbers without a trailing .0", () => {
    expect(formatNumber(88.44)).toBe("88.4");
    expect(formatNumber(32)).toBe("32");
    expect(formatNumber(null)).toBe("–");
  });
});

describe("shareText", () => {
  it("gives the score, course, date and stats", () => {
    const r = round({
      courseName: "Test Golf Club",
      playedOn: "2025-11-01",
      holes: [
        hole(1, { par: 4, strokes: 4, putts: 2, fairwayHit: true, gir: true }),
        hole(2, { par: 3, strokes: 2, putts: 1, gir: true }),
      ],
    });
    expect(shareText(r)).toBe(
      "TeeMetric: 6 (-1) at Test Golf Club, Sat, Nov 1, 2025, Front 9.\n" +
        "Fairways 1/1 · Greens 2/2 · Putts 3 · Best hole: Birdie #2",
    );
  });

  it("says how far an unfinished round got and leaves out unrecorded stats", () => {
    const r = round({ holes: [hole(1, { strokes: 5 }), hole(2)] });
    expect(shareText(r)).toBe(
      "TeeMetric: 5 (+1) (thru 1) at Test Golf Club, Sat, Nov 1, 2025, Front 9.\nBest hole: Bogey #1",
    );
  });
});

describe("roundInsight", () => {
  it("needs at least 3 scored holes", () => {
    expect(roundInsight(round({ holes: [hole(1, { strokes: 4 })] }))).toBeNull();
  });

  it("calls out three-putts first", () => {
    const holes = [1, 2, 3].map((n) => hole(n, { strokes: 5, putts: 3 }));
    expect(roundInsight(round({ holes }))).toContain("3 three-putts");
  });

  it("gives par 3 distances in the golfer's unit", () => {
    const holes = [1, 2, 3].map((n) => hole(n, { par: n === 3 ? 4 : 3, strokes: n === 3 ? 4 : 5 }));
    expect(roundInsight(round({ holes }), "metres")).toContain("110–165 m");
  });
});
