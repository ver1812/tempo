export type Phase = "Countdown" | "Focus" | "Short break" | "Long break";
export type Timer = {
  phase: Phase;
  total: number;
  left: number;
  end: number;
  label: string;
  round: number;
  id: string;
};
export function timer(
  phase: Phase,
  total: number,
  round = 1,
  label = "",
): Timer {
  return {
    phase,
    total,
    left: total,
    end: 0,
    round,
    label,
    id: crypto.randomUUID(),
  };
}
export const remaining = (t: Timer, now: number) =>
  t.end ? Math.max(0, t.end - now) : t.left;
export function toggle(t: Timer, now: number) {
  return t.end
    ? { ...t, left: remaining(t, now), end: 0 }
    : { ...t, end: now + t.left };
}
export function next(
  t: Timer,
  settings: { cycles: number; durations: Record<Phase, number> },
) {
  const last = t.round >= settings.cycles;
  const phase =
    t.phase === "Focus" ? (last ? "Long break" : "Short break") : "Focus";
  return timer(
    phase,
    settings.durations[phase] * 60000,
    t.phase === "Short break"
      ? t.round + 1
      : t.phase === "Long break"
        ? 1
        : t.round,
  );
}
export const pad = (n: number) => String(n).padStart(2, "0");
export function duration(ms: number, watch = false) {
  const s = watch ? Math.floor(ms / 1000) : Math.ceil(ms / 1000);
  return (
    (watch || s >= 3600 ? pad(Math.floor(s / 3600)) + ":" : "") +
    pad(Math.floor(s / 60) % 60) +
    ":" +
    pad(s % 60) +
    (watch ? "." + pad(Math.floor(ms / 10) % 100) : "")
  );
}
export const angles = (h: number, m: number, s: number) => [
  (h % 12) * 30 + m / 2 + s / 120,
  m * 6 + s / 10,
  s * 6,
];
export function zoned(date: Date, zone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, +p.value]),
  );
  const { year, month, day, hour, minute, second } = parts;
  return {
    hour,
    minute,
    second,
    stamp: Date.UTC(year, month - 1, day, hour, minute),
    day: Date.UTC(year, month - 1, day),
  };
}
