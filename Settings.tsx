import { backup, restore } from "./backup";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useApp, set, zones, defaults, type State } from "./state";
import { file, play, sounds, silence } from "./audio";
import { timer, type Phase } from "./engine";
export function Settings({
  close,
  install,
  focus,
}: {
  close: () => void;
  install: (() => void) | null;
  focus: boolean;
}) {
  const s = useApp(),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    if (focus) ref.current?.querySelector("#routine")?.scrollIntoView();
    return silence;
  }, []);
  function check(k: keyof State, text: string) {
    return (
      <label>
        {text}
        <input
          type="checkbox"
          checked={!!s[k]}
          onChange={(e) => {
            set({ [k]: e.target.checked });
            if (k === "notify" && e.target.checked && "Notification" in window)
              Notification.requestPermission().catch(() =>
                set({ notify: false }),
              );
          }}
        />
      </label>
    );
  }
  function select(k: keyof State, text: string, list: string[]) {
    return (
      <label>
        {text}
        <select
          value={String(s[k])}
          onChange={(e) => set({ [k]: e.target.value })}
        >
          {list.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    );
  }
  function number(
    text: string,
    n: number,
    max: number,
    change: (n: number) => void,
  ) {
    return (
      <label>
        {text}
        <input
          key={n}
          type="number"
          defaultValue={n}
          min="1"
          max={max}
          onBlur={(e) => {
            const v = Math.round(Math.max(1, Math.min(max, +e.target.value)));
            e.target.value = String(v);
            change(v);
          }}
        />
      </label>
    );
  }
  function routine(durations: State["durations"]) {
    const { t } = s;
    set({
      durations,
      ...(!t.end && t.left === t.total && t.phase !== "Countdown"
        ? { t: timer(t.phase, durations[t.phase] * 60000, t.round) }
        : {}),
    });
  }
  return (
    <dialog className="settings" ref={ref} onCancel={close}>
      <div className="line">
        <h2>Settings</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <h3>Appearance</h3>
      {select("theme", "Theme", ["Dark", "Light", "System"])}
      <div className="presets">
        {[
          "#ff8967",
          "#ac96ff",
          "#6eaafa",
          "#5dd6a8",
          "#f5bd48",
          "#f780ac",
          "#aeaeae",
        ].map((c, i) => (
          <button
            key={c}
            aria-label={
              ["Coral", "Lavender", "Ocean", "Mint", "Amber", "Rose", "Mono"][i]
            }
            style={{ background: c, color: "#101113", width: 36 }}
            onClick={() => set({ accent: c })}
          >
            {s.accent === c ? "✓" : ""}
          </button>
        ))}
      </div>
      {select("face", "Clock", ["Both", "Analog", "Digital"])}
      {select("zone", "Timezone", zones)}
      {check("format24", "24-hour time")}
      {check("numbers", "Numerals")}
      {check("date", "Show date")}
      {check("seconds", "Seconds")}
      {check("smooth", "Smooth second hand")}
      {check("reduce", "Reduce motion")}
      <h3>Keep screen awake</h3>
      {check("focusWake", "Focus sessions")}
      {check("wake", "Countdown")}
      {check("deskWake", "Desk clock")}
      <h3 id="routine">Pomodoro · minutes</h3>
      <div className="presets">
        {[
          [25, 5, 15],
          [50, 10, 30],
          [15, 3, 10],
          [90, 15, 30],
        ].map(([a, b, c], i) => (
          <button
            key={a}
            onClick={() =>
              routine({
                ...s.durations,
                Focus: a,
                "Short break": b,
                "Long break": c,
              })
            }
          >
            {["Classic", "Deep work", "Quick focus", "Extended"][i]}
          </button>
        ))}
      </div>
      {(["Focus", "Short break", "Long break"] as const).map((p, i) => (
        <div key={p}>
          {number(p, s.durations[p], [180, 60, 120][i], (n) =>
            routine({ ...s.durations, [p]: n }),
          )}
        </div>
      ))}
      {number("Sessions per cycle", s.cycles, 12, (cycles) => set({ cycles }))}
      {check("autoBreak", "Start breaks on dismissal")}
      {check("autoFocus", "Start focus on dismissal")}
      <h3>Alarms</h3>
      {(Object.keys(s.alarm) as Phase[]).map((p) => (
        <div key={p} className="line">
          <label>
            {p}
            <select
              value={s.alarm[p]}
              onChange={(e) =>
                set({ alarm: { ...s.alarm, [p]: e.target.value } })
              }
            >
              {[...sounds, ...s.custom].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <button
            onClick={() =>
              play(s.alarm[p], s.level).catch(() =>
                alert("Unable to play this file"),
              )
            }
          >
            Test
          </button>
        </div>
      ))}
      <label>
        Volume {s.level}%
        <input
          type="range"
          value={s.level}
          onChange={(e) => set({ level: +e.target.value })}
        />
      </label>
      {number("Repeat every (seconds)", s.repeat, 60, (repeat) =>
        set({ repeat }),
      )}
      {check("ramp", "Gradual volume")}
      {check("notify", "Desktop notifications")}
      <label>
        Upload sound
        <input
          type="file"
          accept="audio/*"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const name = prompt("Sound name", f.name)?.trim();
            if (!name || [...sounds, ...s.custom].includes(name)) return;
            try {
              await file(name, f);
              set({ custom: [...s.custom, name] });
            } catch {
              alert("Could not store sound");
            }
          }}
        />
      </label>
      {s.custom.map((n) => (
        <div key={n}>
          <button
            onClick={async () => {
              const name = prompt("Rename sound", n)?.trim();
              if (!name || [...sounds, ...s.custom].includes(name)) return;
              const blob = await file(n);
              if (!blob) return;
              await file(name, blob);
              const alarm = { ...s.alarm };
              for (const p of Object.keys(alarm) as Phase[])
                if (alarm[p] === n) alarm[p] = name;
              set({ custom: s.custom.map((c) => (c === n ? name : c)), alarm });
              await file(n, null);
            }}
          >
            Rename
          </button>
          <button
            onClick={async () => {
              await file(n, null);
              const alarm = { ...s.alarm };
              for (const p of Object.keys(alarm) as Phase[])
                if (alarm[p] === n) alarm[p] = sounds[0];
              set({ custom: s.custom.filter((x) => x !== n), alarm });
            }}
          >
            Remove {n}
          </button>
        </div>
      ))}
      <h3>Tempo · v1</h3>
      {install ? (
        <button onClick={install}>Install Tempo</button>
      ) : (
        <p>
          Install via your browser menu or Share → Add to Home Screen on iOS.
        </p>
      )}
      {check("keys", "Keyboard shortcuts")}
      <small>
        1–4 navigate · Space start/pause · R reset · L lap · F fullscreen · M
        mute alarm · , settings
      </small>
      <div className="presets">
        <button
          onClick={() => backup().catch(() => alert("Unable to export backup"))}
        >
          Export backup
        </button>
        <label>
          Import
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f)
                restore(f).catch(() => alert("Unable to restore this backup"));
            }}
          />
        </label>
        <button
          onClick={() =>
            confirm("Clear focus history?") && set({ history: {} })
          }
        >
          Clear history
        </button>
        <button
          onClick={() =>
            confirm("Reset preferences?") &&
            set({
              ...defaults,
              t: s.t,
              history: s.history,
              watch: s.watch,
              custom: s.custom,
            })
          }
        >
          Reset preferences
        </button>
      </div>
    </dialog>
  );
}
