import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Clock3,
  Timer,
  TimerReset,
  Globe2,
  Maximize,
  Minimize,
  Settings2,
  Play,
  Coffee,
  Sun,
} from "lucide-react";
import { registerSW } from "virtual:pwa-register";
import { Clock } from "./Clock";
import { Countdown, Alert } from "./Timer";
import { Settings } from "./Settings";
import { time, Watch, World } from "./Tools";
import { useApp, set, city } from "./state";
import { duration, remaining, timer } from "./engine";
import "./style.css";
const pages = ["clock", "timer", "stopwatch", "world"];
const labels = ["Clock", "Timer", "Stopwatch", "World clock"];
const icons = [Clock3, Timer, TimerReset, Globe2];
let promptEvent: (Event & { prompt?: () => void }) | undefined;
let update = false;
const refresh = registerSW({
  onNeedRefresh() {
    update = true;
  },
});
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptEvent = e;
});
function App() {
  const s = useApp(),
    { t } = s;
  const [page, show] = useState("clock"),
    [settings, open] = useState(false),
    [full, expand] = useState(false),
    [awake, lock] = useState(""),
    [now, tick] = useState(Date.now);
  const date = new Date(now),
    left = remaining(t, now),
    done = left === 0,
    active = !!t.end || t.total !== t.left,
    focus = page === "pomodoro",
    home = page === "clock";
  const reduced =
    s.reduce || matchMedia("(prefers-reduced-motion: reduce)").matches;
  function go(p: string) {
    const { t, durations } = useApp.getState();
    if (
      (p === "timer" || p === "pomodoro") &&
      (p === "timer") !== (t.phase === "Countdown")
    ) {
      if (
        (t.end && t.end <= Date.now()) ||
        ((t.end || t.left !== t.total) &&
          !confirm("End the current session to switch modes?"))
      ) {
        history.replaceState(null, "", "#/" + page);
        return;
      }
      const phase = p === "timer" ? "Countdown" : "Focus";
      set({ t: timer(phase, durations[phase] * 60000) });
    }
    show(p);
    if (location.hash !== "#/" + p) location.hash = "/" + p;
  }
  function fullscreen() {
    if (full) {
      expand(false);
      if (document.fullscreenElement) void document.exitFullscreen();
    } else {
      expand(true);
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }
  useEffect(() => {
    const route = () => {
      const p = location.hash.slice(2);
      go(pages.includes(p) || p === "pomodoro" ? p : "clock");
    };
    if (!location.hash) route();
    else if (page === "clock" && location.hash !== "#/clock") route();
    const fs = () => expand(!!document.fullscreenElement);
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && full) expand(false);
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        !s.keys ||
        settings ||
        e.repeat ||
        /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)
      )
        return;
      const k = e.key.toLowerCase();
      if (done && k !== "m") return;
      if (k === "f") fullscreen();
      else if (k === "," || k === "?") open(true);
      else if (pages[+k - 1]) go(pages[+k - 1]);
      else if ([" ", "m", "l", "r"].includes(k)) {
        e.preventDefault();
        document
          .querySelector<HTMLButtonElement>('[data-key="' + k + '"]')
          ?.click();
      }
    }
    window.addEventListener("hashchange", route);
    document.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fs);
    return () => {
      window.removeEventListener("hashchange", route);
      document.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fs);
    };
  }, [page, full, s.keys, settings, done]);
  useEffect(() => {
    const run = () => tick(Date.now());
    const id = setInterval(
      run,
      page === "stopwatch" && s.watch.start
        ? 16
        : page === "clock" && s.seconds && s.smooth && !reduced
          ? 50
          : 250,
    );
    document.addEventListener("visibilitychange", run);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", run);
    };
  }, [page, s.watch.start, s.seconds, s.smooth, reduced]);
  useEffect(() => {
    if (t.end && !done) {
      const id = setTimeout(
        () => tick(Date.now()),
        Math.min(2147483647, Math.max(0, t.end - Date.now())),
      );
      return () => clearTimeout(id);
    }
  }, [t.end, done]);
  const title = done
    ? "Time’s up!"
    : active
      ? duration(left) + " · " + (!t.end ? "Paused" : t.label || t.phase)
      : labels[pages.indexOf(page)] || "Pomodoro";
  useEffect(() => {
    document.title = title + " · Tempo";
  }, [title]);
  const keep = !!(
    (full && home && s.deskWake) ||
    (t.end &&
      !done &&
      ((t.phase === "Focus" && s.focusWake) ||
        (t.phase === "Countdown" && s.wake)))
  );
  useEffect(() => {
    let current: WakeLockSentinel | undefined,
      stop = false;
    async function request() {
      if (!keep || document.hidden) return;
      try {
        current = await navigator.wakeLock.request("screen");
        if (stop) {
          await current.release();
          return;
        }
        lock("Screen awake");
        current.onrelease = () => {
          if (!stop) lock("Wake lock released");
        };
      } catch {
        if (!stop) lock("Wake lock unavailable");
      }
    }
    lock("");
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      stop = true;
      void current?.release();
      document.removeEventListener("visibilitychange", request);
    };
  }, [keep]);
  const light =
    s.theme === "Light" ||
    (s.theme === "System" &&
      matchMedia("(prefers-color-scheme: light)").matches);
  const link = focus || page === "timer";
  const zone = s.zone;
  return (
    <div
      className={
        "app " +
        (light ? "light " : "") +
        (full ? "full " : "") +
        (reduced ? "reduce" : "")
      }
      style={{ "--tone": s.accent } as React.CSSProperties}
    >
      <header>
        <div className="brand">
          <img src="/icon-192.png" alt="" />
          tempo<span>.</span>
        </div>
        <nav>
          {pages.map((p, i) => {
            const Icon = icons[i];
            return (
              <button
                key={p}
                className={p === page || (focus && i === 1) ? "active" : ""}
                onClick={() =>
                  go(i === 1 && t.phase !== "Countdown" ? "pomodoro" : p)
                }
              >
                <Icon />
                {labels[i]}
              </button>
            );
          })}
        </nav>
        <div className="actions">
          {active && !link && (
            <button
              className="count"
              onClick={() => go(t.phase === "Countdown" ? "timer" : "pomodoro")}
            >
              {duration(left)}
            </button>
          )}
          <button aria-label="Fullscreen" onClick={fullscreen}>
            {full ? <Minimize /> : <Maximize />}
          </button>
          <button aria-label="Settings" onClick={() => open(true)}>
            <Settings2 />
          </button>
        </div>
      </header>
      <main>
        {home ? (
          <div className="center stack home">
            <div className="location">
              <i /> {city(zone)} <span>·</span>{" "}
              {
                new Intl.DateTimeFormat("en-GB", {
                  timeZone: zone,
                  timeZoneName: "short",
                })
                  .formatToParts(date)
                  .find((p) => p.type === "timeZoneName")?.value
              }
            </div>
            {s.face !== "Digital" && (
              <Clock
                date={date}
                zone={zone}
                seconds={s.seconds}
                numbers={s.numbers}
                smooth={s.smooth && !reduced}
              />
            )}
            <div>
              {s.face !== "Analog" && (
                <div className={s.face === "Digital" ? "big" : "digital"}>
                  {time(date, zone, s.format24, s.seconds)}
                </div>
              )}
              {s.date && (
                <p>
                  {date.toLocaleDateString("en-GB", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    timeZone: zone,
                  })}
                </p>
              )}
            </div>
            <div className="controls">
              <button className="primary" onClick={() => go("timer")}>
                <Play />
                Timer
              </button>
              <button onClick={() => go("pomodoro")}>
                <Coffee />
                Focus
              </button>
            </div>
          </div>
        ) : link ? (
          <Countdown
            key={page}
            now={now}
            focus={focus}
            settings={() => open(true)}
            go={go}
          />
        ) : page === "world" ? (
          <World now={now} />
        ) : (
          <Watch now={now} />
        )}
      </main>
      {awake && (
        <small className="notice">
          <Sun />
          {awake}
        </small>
      )}
      {s.error && (
        <button onClick={() => set({ error: "" })}>{s.error} ×</button>
      )}
      {update && !active && !s.watch.start && (
        <button onClick={() => refresh(true)}>Update Tempo</button>
      )}
      {settings && !done && (
        <Settings
          close={() => open(false)}
          focus={focus}
          install={
            promptEvent
              ? () => {
                  promptEvent?.prompt?.();
                  promptEvent = undefined;
                }
              : null
          }
        />
      )}
      {done && <Alert />}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
