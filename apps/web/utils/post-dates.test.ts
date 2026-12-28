import { describe, expect, it } from "vitest";

import { changeDates, fromDay, toDay } from "./post-dates";

const now = new Date("2026-12-28T03:00:00Z");
const created = new Date("2026-01-07T15:00:00Z"); // January 8 in Korea
const updated = new Date("2026-02-01T00:00:00Z");

describe("toDay and fromDay", () => {
  it("should use the day in Korea", () => {
    expect(toDay(created)).toBe("2026-01-08");
  });

  it("should give the same day back", () => {
    expect(toDay(fromDay("2026-03-04", now))).toBe("2026-03-04");
  });

  it("should keep the time for today", () => {
    expect(fromDay("2026-12-28", now)).toEqual(now);
  });
});

describe("changeDates", () => {
  const keep = { date: "2026-01-08", markUpdated: false };

  it("should leave both dates alone on a plain save", () => {
    expect(
      changeDates({ created_at: created, updated_at: updated }, keep, now),
    ).toEqual({ created_at: created, updated_at: updated });
  });

  it("should set the updated date when asked to", () => {
    expect(
      changeDates(
        { created_at: created, updated_at: created },
        { ...keep, markUpdated: true },
        now,
      ),
    ).toEqual({ created_at: created, updated_at: now });
  });

  it("should move both dates of a post that was never updated", () => {
    const date = new Date("2026-03-04T00:00:00Z");
    expect(
      changeDates(
        { created_at: created, updated_at: created },
        { date: "2026-03-04", markUpdated: false },
        now,
      ),
    ).toEqual({ created_at: date, updated_at: date });
  });

  it("should never show an update before the post itself", () => {
    const date = new Date("2026-03-04T00:00:00Z");
    expect(
      changeDates(
        { created_at: created, updated_at: updated },
        { date: "2026-03-04", markUpdated: false },
        now,
      ),
    ).toEqual({ created_at: date, updated_at: date });
  });
});
