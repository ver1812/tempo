import { expect, test } from "vitest";
import {
  angles,
  timer,
  next,
  toggle,
  remaining,
  zoned,
  duration,
} from "./engine";
test("hands carry fractional minutes", () =>
  expect(angles(12, 30, 30)).toEqual([15.25, 183, 180]));
test("reload and pause preserve time", () => {
  const t = toggle(timer("Countdown", 3000), 1);
  expect(remaining(JSON.parse(JSON.stringify(t)), 1001)).toBe(2000);
  expect(remaining(toggle(t, 1001), 8000)).toBe(2000);
  expect(remaining(t, 9999)).toBe(0);
});
test("cycles", () => {
  const settings = {
    cycles: 4,
    durations: { Countdown: 5, Focus: 25, "Short break": 5, "Long break": 15 },
  };
  const rest = next(timer("Focus", 1500000, 4), settings);
  expect(rest.phase).toBe("Long break");
  expect(next(rest, settings).round).toBe(1);
  expect(next(timer("Short break", 300000), settings).round).toBe(2);
});
test("fractional offsets and DST", () => {
  const d = new Date("2026-07-01T12:00Z");
  expect(zoned(d, "Asia/Kolkata").minute).toBe(30);
  expect(zoned(d, "Europe/Dublin").hour).toBe(13);
  expect(zoned(new Date("2026-01-01T12:00Z"), "Europe/Dublin").hour).toBe(12);
});
test("rounding", () => {
  expect(duration(1)).toBe("00:01");
  expect(duration(3612345, true)).toBe("01:00:12.34");
});
