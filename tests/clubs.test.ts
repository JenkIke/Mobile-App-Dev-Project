// Club averages from marked shots (utils/clubStats.ts) and the caddie's club choice
// (utils/clubSuggestion.ts).
import { describe, expect, it } from "@jest/globals";
import type { BagClub } from "@/services/bag";
import { clubDistances } from "@/utils/clubStats";
import { explainSuggestion, suggestClub } from "@/utils/clubSuggestion";
import { round, shot, trackedHole } from "./helpers";

describe("clubDistances", () => {
  // Driver 0 → 200 m, 7 iron 200 → 290 m, putt holed. Hole 2: a 7 iron, then picked up.
  const r1 = round({
    id: "a",
    playedOn: "2025-12-01",
    holes: [
      trackedHole(1, [
        shot(0, { clubId: "driver" }),
        shot(200, { clubId: "7i" }),
        shot(290, { clubId: "putter", putt: true, holed: true }),
      ]),
      trackedHole(2, [shot(0, { clubId: "7i" })]),
    ],
  });

  it("measures each shot to the next one, in yards", () => {
    const avg = clubDistances([r1]);
    expect(avg.driver).toEqual({ avgYds: 219, shots: 1 });
    expect(avg["7i"]).toEqual({ avgYds: 98, shots: 1 });
  });

  it("leaves out putts and a last shot with nothing after it", () => {
    const avg = clubDistances([r1]);
    expect(avg.putter).toBeUndefined();
    expect(avg["7i"].shots).toBe(1);
  });

  it("measures a holed shot from off the green to the pin", () => {
    const chipIn = round({ holes: [trackedHole(1, [shot(280, { clubId: "sw", holed: true })])] });
    expect(clubDistances([chipIn]).sw.avgYds).toBe(22);
  });

  it("ignores older rounds saved without clubs", () => {
    const old = round({
      holes: [trackedHole(1, [shot(0), shot(100, { putt: true, holed: true })])],
    });
    expect(clubDistances([old])).toEqual({});
  });

  it("uses only the 10 newest rounds with clubs", () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      round({
        id: `m${i}`,
        playedOn: `2025-10-${String(i + 1).padStart(2, "0")}`,
        holes: [
          trackedHole(1, [shot(0, { clubId: "pw" }), shot(100, { putt: true, holed: true })]),
        ],
      }),
    );
    expect(clubDistances(many).pw.shots).toBe(10);
  });
});

describe("suggestClub", () => {
  const bag: BagClub[] = [
    { clubId: "7i", carryYds: null, loft: null },
    { clubId: "8i", carryYds: 140, loft: null },
  ];

  it("uses a GPS average once a club has 3 or more shots", () => {
    const s = suggestClub(150, bag, { "7i": { avgYds: 155, shots: 3 } });
    expect(s).toMatchObject({ clubId: "7i", source: "gps", carryYds: 155, shots: 3 });
  });

  it("falls back to a typical distance with fewer than 3 shots", () => {
    const s = suggestClub(150, bag, { "7i": { avgYds: 155, shots: 2 } });
    expect(s).toMatchObject({ clubId: "7i", source: "typical", carryYds: 145 });
  });

  it("prefers the carry typed in My Bag over a GPS average", () => {
    const s = suggestClub(150, [{ clubId: "7i", carryYds: 160, loft: null }], {
      "7i": { avgYds: 120, shots: 9 },
    });
    expect(s).toMatchObject({ source: "bag", carryYds: 160 });
  });

  it("picks the shortest club that reaches, or the longest if none do", () => {
    expect(suggestClub(130, bag).clubId).toBe("8i");
    expect(suggestClub(250, bag).clubId).toBe("7i");
  });

  it("suggests the putter close to the pin, and still works with an empty bag", () => {
    expect(suggestClub(10, [{ clubId: "putter", carryYds: null, loft: null }]).clubId).toBe(
      "putter",
    );
    expect(suggestClub(150, []).source).toBe("typical");
  });
});

describe("explainSuggestion", () => {
  it("says where the distance came from, in the golfer's unit", () => {
    const gps = suggestClub(150, [{ clubId: "7i", carryYds: null, loft: null }], {
      "7i": { avgYds: 155, shots: 4 },
    });
    expect(explainSuggestion(gps, 150, "metres")).toBe(
      "Your 7 Iron averages 142 m over 4 shots you marked, the shortest club that reaches 137 m.",
    );
    const typical = suggestClub(150, []);
    expect(explainSuggestion(typical, 150)).toContain("pick your club when you mark shots");
  });
});
