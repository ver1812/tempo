import { file, sounds } from "./audio";
import { defaults, save, useApp, set, zones } from "./state";
const keys = Object.keys(defaults).filter(
  (k) => !["watch", "t", "error"].includes(k),
);
export async function backup() {
  const state = useApp.getState();
  const audio = await Promise.all(
    state.custom.map(async (name) => {
      const data = await file(name);
      if (!data) throw Error();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(data);
      });
    }),
  );
  const { t, watch, error, ...preferences } = state;
  save(
    new Blob([JSON.stringify({ version: 1, preferences, audio })], {
      type: "application/json",
    }),
    "tempo.json",
  );
}
export async function restore(input: File) {
  const { version, preferences: p, audio } = JSON.parse(await input.text());
  const object = (x: unknown) =>
    x && typeof x === "object" && !Array.isArray(x);
  const positive = (n: unknown) =>
    typeof n === "number" && Number.isFinite(n) && n > 0;
  if (
    version !== 1 ||
    !object(p) ||
    keys.some(
      (k) =>
        typeof p[k] !== typeof defaults[k as keyof typeof defaults] ||
        p[k] === null,
    ) ||
    !zones.includes(p.zone) ||
    !Array.isArray(p.cities) ||
    !p.cities.every((z: string) => zones.includes(z)) ||
    !object(p.history) ||
    !Object.values(p.history).every(
      (a) => Array.isArray(a) && a.every(positive),
    ) ||
    !object(p.presets) ||
    !Object.values(p.presets).every(positive) ||
    !Number.isInteger(p.cycles) ||
    p.cycles < 1 ||
    p.cycles > 12 ||
    p.repeat < 1 ||
    p.repeat > 60 ||
    p.level < 0 ||
    p.level > 100 ||
    !Array.isArray(p.custom) ||
    !p.custom.every(
      (n: unknown) => typeof n === "string" && !sounds.includes(n),
    ) ||
    !Array.isArray(audio) ||
    audio.length !== p.custom.length ||
    !Object.keys(defaults.alarm).every(
      (k) =>
        [...sounds, ...p.custom].includes(p.alarm[k]) &&
        positive(p.durations[k]),
    )
  )
    throw Error();
  const blobs = await Promise.all(
    audio.map(async (url: string) => {
      if (!/^data:audio\/[\w.+-]+;base64,/.test(url)) throw Error();
      return (await fetch(url)).blob();
    }),
  );
  if (!confirm("Replace settings, alarms, cities, presets and history?"))
    return;
  for (const [i, name] of p.custom.entries()) await file(name, blobs[i]);
  for (const name of useApp.getState().custom)
    if (!p.custom.includes(name)) await file(name, null);
  set(Object.fromEntries(keys.map((k) => [k, p[k]])));
}
