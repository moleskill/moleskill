import { describe, expect, it } from "vitest";
import { startOfDayInTimeZone } from "@/lib/timezone";

describe("startOfDayInTimeZone", () => {
  it("converts the local start of day to UTC", () => {
    expect(startOfDayInTimeZone("2026-12-10", "Asia/Dushanbe").toISOString()).toBe("2026-12-09T19:00:00.000Z");
  });

  it("uses the correct daylight-saving offset", () => {
    expect(startOfDayInTimeZone("2026-03-08", "America/New_York").toISOString()).toBe("2026-03-08T05:00:00.000Z");
    expect(startOfDayInTimeZone("2026-03-09", "America/New_York").toISOString()).toBe("2026-03-09T04:00:00.000Z");
  });
});
