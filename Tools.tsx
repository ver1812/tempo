import { useState } from "react";
import { Clock } from "./Clock";
import { city, zones, local, useApp, set, save, dayKey } from "./state";
import { zoned, duration, pad } from "./engine";
import { X, ArrowUp, ArrowDown, Sun, Moon } from "lucide-react";
export function time(d: Date, zone: string, format24: boolean, seconds = true) {
  return d.toLocaleTimeString("en-GB", {
    timeZone: zone,
    hourCycle: format24 ? "h23" : "h12",
    hour: "2-digit",
    minute: "2-digit",
    second: seconds ? "2-digit" : undefined,
  });
}
const aliases: Record<string, string> = {
  "Asia/Calcutta": "Mumbai · India",
  "Asia/Kolkata": "Mumbai · India",
  "America/New_York": "New York · USA",
  "Europe/London": "London · UK",
  "Europe/Dublin": "Dublin · Ireland",
  "Asia/Tokyo": "Tokyo · Japan",
  "Australia/Sydney": "Sydney · Australia",
  "Europe/Paris": "Paris · France",
  "America/Los_Angeles": "Los Angeles · USA",
};
export function World({ now }: { now: number }) {
  const { cities, format24 } = useApp();
  const [query, search] = useState(""),
    [compare, change] = useState<Date | null>(null);
  const date = compare || new Date(now),
    home = zoned(date, local);
  const list = cities.filter((z) => z !== local);
  function move(a: number, b: number) {
    const copy = list.slice();
    copy.splice(b, 0, ...copy.splice(a, 1));
    set({ cities: copy });
  }
  return (
    <div className="wide">
      <h1>World clock</h1>
      <input
        aria-label="Find a city"
        type="search"
        placeholder="Search cities or regions"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {query && (
        <div className="results">
          {zones
            .filter(
              (z) =>
                z !== local &&
                !list.includes(z) &&
                (z + " " + city(z) + " " + (aliases[z] || ""))
                  .toLowerCase()
                  .includes(query.toLowerCase()),
            )
            .slice(0, 8)
            .map((z) => (
              <button
                key={z}
                onClick={() => {
                  set({ cities: [...list, z] });
                  search("");
                }}
              >
                + {aliases[z] || z.replaceAll("_", " ")}
              </button>
            ))}
        </div>
      )}
      <div className="line">
        <input
          type="date"
          aria-label="Compare date"
          value={dayKey(date)}
          onChange={(e) => {
            if (e.target.value)
              change(
                new Date(
                  e.target.value +
                    "T" +
                    pad(home.hour) +
                    ":" +
                    pad(home.minute),
                ),
              );
          }}
        />
        <input
          type="range"
          aria-label="Compare time"
          min={0}
          max={1439}
          value={home.hour * 60 + home.minute}
          onChange={(e) => {
            const d = new Date(date);
            d.setHours(0, +e.target.value, 0, 0);
            change(d);
          }}
        />
        <button onClick={() => change(null)}>
          {compare ? "Back to now" : "Live"}
        </button>
      </div>
      {[local, ...list].map((z, j) => {
        const i = j - 1,
          v = zoned(date, z),
          diff = (v.stamp - home.stamp) / 60000,
          day = (v.day - home.day) / 86400000;
        return (
          <div
            className="line row"
            key={z}
            draggable={i >= 0}
            onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const a = Number(e.dataTransfer.getData("text/plain"));
              if (i >= 0 && Number.isInteger(a) && list[a]) move(a, i);
            }}
          >
            <Clock zone={z} date={date} mini seconds={false} />
            <div className="grow">
              <strong>{aliases[z]?.split(" · ")[0] || city(z)}</strong>
              <small>
                {i < 0
                  ? "Local time"
                  : (diff < 0 ? "−" : "+") +
                    Math.floor(Math.abs(diff) / 60) +
                    "h " +
                    (diff % 60 ? Math.abs(diff % 60) + "m" : "")}{" "}
                · {day < 0 ? "Yesterday" : day > 0 ? "Tomorrow" : "Today"}
              </small>
            </div>
            {v.hour >= 6 && v.hour < 18 ? <Sun /> : <Moon />}
            <b>{time(date, z, format24, !compare)}</b>
            {i >= 0 && (
              <div className="actions">
                <button
                  aria-label="Move up"
                  disabled={!i}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp />
                </button>
                <button
                  aria-label="Move down"
                  disabled={i === list.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown />
                </button>
                <button
                  aria-label="Remove city"
                  onClick={() => set({ cities: list.filter((c) => c !== z) })}
                >
                  <X />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function Watch({ now }: { now: number }) {
  const { watch: w } = useApp();
  const ms = w.elapsed + (w.start ? Math.max(now - w.start, 0) : 0);
  const splits = w.laps.map((x, i) => x - (w.laps[i - 1] || 0));
  return (
    <div className="wide center">
      <p className="eyebrow">Stopwatch</p>
      <div className="big">{duration(ms, true)}</div>
      <div className="controls">
        <button
          data-key="r"
          onClick={() => {
            if (!w.laps.length || confirm("Clear stopwatch and laps?"))
              set({ watch: { start: 0, elapsed: 0, laps: [] } });
          }}
        >
          Reset
        </button>
        <button
          className="primary"
          data-key=" "
          onClick={() =>
            set({
              watch: {
                ...w,
                start: w.start ? 0 : Date.now(),
                elapsed: w.start ? w.elapsed + Date.now() - w.start : w.elapsed,
              },
            })
          }
        >
          {w.start ? "Pause" : ms ? "Resume" : "Start"}
        </button>
        <button
          data-key="l"
          disabled={!w.start}
          onClick={() =>
            set({
              watch: {
                ...w,
                laps: [...w.laps, w.elapsed + Date.now() - w.start],
              },
            })
          }
        >
          Lap
        </button>
      </div>
      {!!w.laps.length && (
        <>
          <button
            onClick={() =>
              save(
                new Blob([
                  "Lap,Split ms,Total ms\n" +
                    w.laps
                      .map((x, i) => [i + 1, splits[i], x].join(","))
                      .join("\n"),
                ]),
                "laps.csv",
              )
            }
          >
            Export CSV
          </button>
          <div className="line row">
            <span>Lap</span>
            <span>Split</span>
            <span>Total</span>
          </div>
          {w.laps
            .map((x, i) => (
              <div className="line row" key={i}>
                <span>{pad(i + 1)}</span>
                <b
                  style={{
                    color:
                      splits.length < 2
                        ? ""
                        : splits[i] === Math.min(...splits)
                          ? "#56b895"
                          : splits[i] === Math.max(...splits)
                            ? "var(--accent)"
                            : "",
                  }}
                >
                  {duration(splits[i], true)}
                </b>
                <b>{duration(x, true)}</b>
              </div>
            ))
            .reverse()}
        </>
      )}
    </div>
  );
}
