let context: AudioContext | undefined, volume: GainNode | undefined;
export const sounds = [
  "Soft chime",
  "Classic bell",
  "Digital alarm",
  "Gentle piano",
  "Singing bowl",
  "Minimal beep",
  "Silent",
];
export async function unlock() {
  context ??= new AudioContext();
  await context.resume();
}
export function silence() {
  volume?.disconnect();
  volume = undefined;
}
export async function play(name: string, level: number) {
  silence();
  if (name === "Silent") return;
  await unlock();
  const ctx = context!;
  const gain = ctx.createGain();
  gain.gain.value = level / 100;
  gain.connect(ctx.destination);
  volume = gain;
  const index = sounds.indexOf(name);
  if (index < 0) {
    const data = await file(name);
    if (data) {
      const source = ctx.createBufferSource();
      source.buffer = await ctx.decodeAudioData(await data.arrayBuffer());
      source.connect(gain);
      source.start();
      return;
    }
  }
  const notes = [
    [660, 990, 1320],
    [880, 1760],
    [1000, 1000, 1000],
    [392, 494, 587, 784],
    [330, 332, 660],
    [740],
  ][Math.max(0, index)];
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = index === 2 ? "square" : "sine";
    o.frequency.value = f;
    const time = ctx.currentTime + (index === 4 ? 0 : i * 0.23);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(index === 2 ? 0.055 : 0.24, time + 0.015);
    g.gain.exponentialRampToValueAtTime(
      0.0001,
      time + (index === 2 ? 0.2 : 2.5),
    );
    o.connect(g).connect(gain);
    o.start(time);
    o.stop(time + 3);
  });
}
export function file(key: string, blob?: Blob | null) {
  return new Promise<Blob | undefined>((resolve, reject) => {
    const req = indexedDB.open("tempo", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("audio");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("audio", "readwrite"),
        store = tx.objectStore("audio");
      const result =
        blob === null
          ? store.delete(key)
          : blob
            ? store.put(blob, key)
            : store.get(key);
      tx.oncomplete = () => {
        resolve(result.result as Blob);
        db.close();
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}
