import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Bell,
} from "lucide-react";
import { useApp, set, dayKey } from "./state";
import { timer, toggle, remaining, next, duration, pad } from "./engine";
import { time } from "./Tools";
import { unlock, silence, play } from "./audio";
export function activate() {
  const s = useApp.getState();
  unlock().catch(() => set({ error: "Audio blocked. Allow sound for Tempo." }));
  if (
    s.notify &&
    "Notification" in window &&
    Notification.permission === "default"
  )
    Notification.requestPermission().catch(() => set({ notify: false }));
}
export function Countdown({
  now,
  focus,
  settings,
  go,
}: {
  now: number;
  focus: boolean;
  settings: () => void;
  go: (page: string) => void;
}) {
  const s = useApp(),
    { t } = s;
  const left = remaining(t, now),
    idle = !t.end && t.total === t.left;
  const [editing, edit] = useState(false);
  const today = s.history[dayKey(new Date(now))] || [];
  const replace = (total: number, label = "") => {
    set({ t: timer("Countdown", total, 1, label) });
    edit(false);
  };
  const reset = () => {
    set({ t: timer(t.phase, t.total, t.round, t.label) });
    edit(false);
  };
  return (
    <div className="center stack">
      <div className="tabs">
        <button className={!focus ? "active" : ""} onClick={() => go("timer")}>
          Countdown
        </button>
        <button
          className={focus ? "active" : ""}
          onClick={() => go("pomodoro")}
        >
          Pomodoro
        </button>
      </div>
      <div className="ring">
        <svg viewBox="0 0 300 300">
          <circle cx="150" cy="150" r="146" stroke="var(--line)" />
          <circle
            cx="150"
            cy="150"
            r="146"
            transform="rotate(-90 150 150)"
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset={1 - left / t.total}
            stroke="var(--accent)"
          />
        </svg>
        <span className="eyebrow">{t.label || t.phase}</span>
        {!focus && idle && editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                n =
                  (Number(f.get("h")) * 3600 +
                    Number(f.get("m")) * 60 +
                    Number(f.get("s"))) *
                  1000;
              if (n) replace(n, String(f.get("name")).trim());
            }}
          >
            <div>
              {["h", "m", "s"].map((u, i) => (
                <input
                  key={u}
                  aria-label={["Hours", "Minutes", "Seconds"][i]}
                  name={u}
                  type="number"
                  min="0"
                  max={i ? 59 : 99}
                  defaultValue={pad(
                    Math.floor(t.total / [3600000, 60000, 1000][i]) %
                      (i ? 60 : 100),
                  )}
                />
              ))}
            </div>
            <input
              aria-label="Timer name"
              name="name"
              maxLength={24}
              placeholder="Timer name"
              defaultValue={t.label}
            />
            <button type="submit">Set</button>
          </form>
        ) : (
          <>
            <button
              className="digits"
              disabled={focus || !idle}
              onClick={() => edit(true)}
            >
              {duration(left)}
            </button>
            <small>
              {t.end
                ? "Ends at " + time(new Date(t.end), s.zone, s.format24, false)
                : !idle
                  ? "Paused"
                  : focus
                    ? "Session " + t.round + " of " + s.cycles
                    : "Tap time to edit"}
            </small>
          </>
        )}
      </div>
      <div className="controls">
        <button aria-label="Reset" data-key="r" onClick={reset}>
          <RotateCcw />
        </button>
        <button
          className="primary"
          data-key=" "
          disabled={editing}
          onClick={() => {
            activate();
            set({ t: toggle(t, Date.now()) });
          }}
        >
          {t.end ? <Pause /> : <Play />}
          {t.end ? "Pause" : idle ? "Start" : "Resume"}
        </button>
        {focus ? (
          <button aria-label="Skip" onClick={() => set({ t: next(t, s) })}>
            <SkipForward />
          </button>
        ) : (
          <button
            disabled={editing}
            onClick={() =>
              set({
                t: {
                  ...t,
                  total: t.total + 60000,
                  left: t.left + 60000,
                  end: t.end ? t.end + 60000 : 0,
                },
              })
            }
          >
            +1m
          </button>
        )}
      </div>
      {focus ? (
        <>
          <div className="dots">
            {Array.from({ length: s.cycles }, (_, i) => (
              <i key={i} className={i < t.round ? "on" : ""} />
            ))}
          </div>
          <button onClick={settings}>
            <SlidersHorizontal /> Routine
          </button>
          <details>
            <summary>
              Today · {today.length} sessions ·{" "}
              {Math.round(today.reduce((a, b) => a + b, 0) / 60000)} min focused
            </summary>
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(now);
              d.setDate(d.getDate() - i);
              const key = dayKey(d);
              return (
                <p key={key}>
                  {key} ·{" "}
                  {Math.round(
                    (s.history[key] || []).reduce((a, b) => a + b, 0) / 60000,
                  )}{" "}
                  min
                </p>
              );
            })}
          </details>
        </>
      ) : idle ? (
        <>
          <div className="presets">
            {[1, 5, 10, 15, 25, 30, 60].map((n) => (
              <button
                key={n}
                className={n * 60000 === t.total ? "selected" : ""}
                onClick={() => replace(n * 60000)}
              >
                {n}m
              </button>
            ))}
          </div>
          <div className="presets">
            {Object.entries(s.presets).map(([name, n]) => (
              <span key={name}>
                <button onClick={() => replace(n, name)}>{name}</button>
                <button
                  aria-label={"Delete " + name}
                  onClick={() => {
                    const p = { ...s.presets };
                    delete p[name];
                    set({ presets: p });
                  }}
                >
                  ×
                </button>
              </span>
            ))}
            <button
              onClick={() => {
                const name = prompt(
                  "Save duration as",
                  t.label || duration(t.total),
                )?.trim();
                if (name) set({ presets: { ...s.presets, [name]: t.total } });
              }}
            >
              + Save preset
            </button>
          </div>
        </>
      ) : (
        <button
          onClick={() =>
            set({
              t: {
                ...t,
                total: t.total + 300000,
                left: t.left + 300000,
                end: t.end ? t.end + 300000 : 0,
              },
            })
          }
        >
          +5 min
        </button>
      )}
    </div>
  );
}
export function Alert() {
  const s = useApp(),
    { t } = s,
    ref = useRef<HTMLDialogElement>(null);
  const [mute, toggleMute] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
    let stopped = false,
      release = () => {},
      interval: number | undefined;
    const own = async () => {
      if (stopped) return;
      let count = 0;
      const ring = () =>
        play(
          s.alarm[t.phase],
          s.level * (s.ramp ? Math.min(1, ++count / 4) : 1),
        ).catch(() =>
          set({ error: "Audio unavailable. Check your sound permissions." }),
        );
      void ring();
      interval = window.setInterval(ring, s.repeat * 1000);
      if (
        s.notify &&
        "Notification" in window &&
        Notification.permission === "granted" &&
        document.hidden
      ) {
        try {
          const n = new Notification(t.phase + " complete", { tag: t.id });
          n.onclick = () => window.focus();
        } catch {
          void navigator.serviceWorker?.ready.then((r) =>
            r.showNotification(t.phase + " complete", { tag: t.id }),
          );
        }
      }
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    };
    if (!mute) {
      if (navigator.locks) void navigator.locks.request("tempo-alarm", own);
      else void own();
    }
    return () => {
      stopped = true;
      release();
      clearInterval(interval);
      silence();
    };
  }, [mute, t.id]);
  const focus = t.phase !== "Countdown";
  function finish(action: string) {
    const key = dayKey(new Date(t.end));
    const history =
      t.phase === "Focus"
        ? { ...s.history, [key]: [...(s.history[key] || []), t.total] }
        : s.history;
    let upcoming = focus ? next(t, s) : timer(t.phase, t.total, 1, t.label);
    if (action === "extra") upcoming = timer("Countdown", 300000, 1, t.label);
    if (
      action !== "dismiss" ||
      (focus && (upcoming.phase === "Focus" ? s.autoFocus : s.autoBreak))
    ) {
      activate();
      upcoming = toggle(upcoming, Date.now());
    }
    set({ t: upcoming, history });
    if (focus) location.hash = "/pomodoro";
  }
  return (
    <dialog
      className="alert"
      ref={ref}
      onCancel={(e) => e.preventDefault()}
      aria-label="Timer complete"
    >
      <Bell size={54} />
      <h1>{focus ? t.phase + " complete" : "Time’s up!"}</h1>
      <p>
        {t.label} {duration(t.total)}
      </p>
      <button autoFocus className="primary" onClick={() => finish("dismiss")}>
        Dismiss
      </button>
      <div className="controls">
        {!focus && <button onClick={() => finish("extra")}>+5 min</button>}
        <button onClick={() => finish("restart")}>
          {focus ? "Start " + next(t, s).phase : "Restart"}
        </button>
        <button data-key="m" onClick={() => toggleMute(!mute)}>
          {mute ? "Unmute" : "Mute"}
        </button>
      </div>
      {s.error}
    </dialog>
  );
}
