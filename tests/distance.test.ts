import { describe, expect, it } from "@jest/globals";
import {
  bearing,
  distanceMeters,
  formatDistance,
  formatMetersAs,
  formatYards,
  fromYards,
  insidePolygon,
  pathYards,
  toYards,
  yardsBetween,
} from "@/utils/distance";
import { north, TEE } from "./helpers";

describe("GPS distances (Haversine)", () => {
  it("measures a known distance", () => {
    // One degree of latitude is about 111.19 km on a 6371 km Earth
    const a = { latitude: 51, longitude: -114 };
    const b = { latitude: 52, longitude: -114 };
    expect(distanceMeters(a, b) / 1000).toBeCloseTo(111.19, 1);
  });

  it("is zero for the same point and the same both ways", () => {
    const a = north(150);
    expect(distanceMeters(TEE, TEE)).toBe(0);
    expect(distanceMeters(TEE, a)).toBeCloseTo(distanceMeters(a, TEE), 6);
  });

  it("gives golf distances in yards", () => {
    expect(distanceMeters(TEE, north(100))).toBeCloseTo(100, 1);
    expect(yardsBetween(TEE, north(100))).toBe(109);
  });

  it("adds up a dogleg path", () => {
    expect(pathYards([TEE, north(100), north(200)])).toBe(219);
  });

  it("points north at 0 degrees", () => {
    expect(bearing(TEE, north(100))).toBeCloseTo(0, 3);
  });
});

describe("yards or metres", () => {
  it("leaves yards unchanged", () => {
    expect(fromYards(150, "yards")).toBe(150);
    expect(toYards(150, "yards")).toBe(150);
  });

  it("converts to metres for display", () => {
    expect(fromYards(164, "metres")).toBe(150);
    expect(formatYards(150, "metres")).toBe("137 m");
    expect(formatYards(150, "yards")).toBe("150 yds");
  });

  it("shows a typed metre value the same after saving in yards", () => {
    for (let m = 1; m <= 400; m++) {
      expect(fromYards(toYards(m, "metres"), "metres")).toBe(m);
    }
  });

  it("formats GPS accuracy in the golfer's unit", () => {
    expect(formatMetersAs(15, "metres")).toBe("15 m");
    expect(formatMetersAs(15, "yards")).toBe("16 yds");
  });
});

describe("formatDistance (to a course)", () => {
  it("rounds metres and switches to km", () => {
    expect(formatDistance(847)).toBe("850 m");
    expect(formatDistance(2400)).toBe("2.4 km");
    expect(formatDistance(12_400)).toBe("12 km");
  });
});

describe("insidePolygon (on the green)", () => {
  const square = [
    north(290),
    { ...north(290), longitude: -113.9998 },
    { ...north(310), longitude: -113.9998 },
    north(310),
  ];
  it("finds a point inside and outside", () => {
    expect(insidePolygon({ ...north(300), longitude: -113.9999 }, square)).toBe(true);
    expect(insidePolygon(north(200), square)).toBe(false);
  });
});
