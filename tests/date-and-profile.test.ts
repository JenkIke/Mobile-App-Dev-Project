// Calendar dates (utils/date.ts) and Edit Profile validation (utils/profileValidation.ts).
import { describe, expect, it } from "@jest/globals";
import { addDays, daysBetween, formatDayDate, formatShortDate, toISODate } from "@/utils/date";
import { toProfileUpdate, validateProfile } from "@/utils/profileValidation";

describe("dates", () => {
  it("stores local dates as YYYY-MM-DD", () => {
    expect(toISODate(new Date(2025, 0, 5))).toBe("2025-01-05");
  });

  it("adds days across a month end and counts days between", () => {
    expect(addDays("2025-10-30", 3)).toBe("2025-11-02");
    expect(daysBetween("2025-10-30", "2025-11-02")).toBe(3);
    expect(daysBetween("2025-11-02", "2025-10-30")).toBe(-3);
  });

  it("formats dates, adding the year when it isn't this year", () => {
    expect(formatShortDate("2025-10-25")).toBe("Oct 25");
    expect(formatDayDate("2025-11-01")).toBe("Sat, Nov 1, 2025");
  });
});

describe("validateProfile", () => {
  const form = { displayName: "Alex", handicap: "", preferredUnits: "yards" as const };

  it("accepts a name with or without a handicap", () => {
    expect(validateProfile(form)).toBeNull();
    expect(validateProfile({ ...form, handicap: "12.4" })).toBeNull();
    expect(validateProfile({ ...form, handicap: "-2" })).toBeNull();
  });

  it("rejects a missing or long name", () => {
    expect(validateProfile({ ...form, displayName: "   " })).toBe("Enter your name.");
    expect(validateProfile({ ...form, displayName: "x".repeat(81) })).toMatch(/80 characters/);
  });

  it("rejects a badly formed or out-of-range handicap", () => {
    expect(validateProfile({ ...form, handicap: "12.45" })).toMatch(/one decimal place/);
    expect(validateProfile({ ...form, handicap: "abc" })).toMatch(/valid handicap/);
    expect(validateProfile({ ...form, handicap: "60" })).toMatch(/between -54 and 54/);
  });

  it("turns the form into a database update", () => {
    expect(toProfileUpdate({ ...form, displayName: " Alex ", handicap: "" })).toEqual({
      display_name: "Alex",
      handicap: null,
      preferred_units: "yards",
    });
    expect(toProfileUpdate({ ...form, handicap: "8.5" }).handicap).toBe(8.5);
  });
});
