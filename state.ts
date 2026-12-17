import { create } from "zustand";
import { timer, type Phase } from "./engine";
export const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const zones = [
  ...new Set([local, "UTC", ...Intl.supportedValuesOf("timeZone")]),
];
export const city = (zone: string) =>
  zone.split("/").pop()!.replaceAll("_", " ");
export const defaults = {
  theme: "Dark",
  accent: "#ff8967",
  zone: local,
  format24: true,
  face: "Both",
  numbers: true,
  seconds: true,
  smooth: true,
  date: true,
  reduce: false,
  keys: true,
  t: timer("Countdown", 300000),
  durations: { Focus: 25, "Short break": 5, "Long break": 15, Countdown: 5 },
  cycles: 4,
  autoBreak: false,
  autoFocus: false,
  focusWake: true,
  wake: false,
  deskWake: false,
  history: {} as Record<string, number[]>,
  presets: {} as Record<string, number>,
  watch: { start: 0, elapsed: 0, laps: [] as number[] },
  cities: [
    "America/New_York",
    "Europe/London",
    "Asia/Calcutta",
    "Asia/Tokyo",
  ].filter((z) => z !== local),
  alarm: {
    Countdown: "Classic bell",
    Focus: "Soft chime",
    "Short break": "Gentle piano",
    "Long break": "Gentle piano",
  } as Record<Phase, string>,
  level: 65,
  repeat: 5,
  ramp: false,
  notify: false,
  custom: [] as string[],
  error: "",
};
export type State = typeof defaults;
const key = "tempo.v1";
function read() {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return { error: "Browser storage unavailable" };
  }
}
export const useApp = create<State>(() => ({ ...defaults, ...read() }));
export function set(change: Partial<State>) {
  useApp.setState(change);
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ ...useApp.getState(), error: "" }),
    );
  } catch {
    useApp.setState({ error: "Changes could not be saved on this device." });
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === key) useApp.setState(read());
});
export function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const dayKey = (date: Date) => date.toLocaleDateString("sv-SE");
