import { angles, zoned } from "./engine";
export function Clock({
  date,
  zone,
  seconds = true,
  numbers = true,
  smooth = false,
  mini = false,
}: {
  date: Date;
  zone: string;
  seconds?: boolean;
  numbers?: boolean;
  smooth?: boolean;
  mini?: boolean;
}) {
  const { hour, minute, second } = zoned(date, zone);
  const a = angles(
    hour,
    minute,
    second + (smooth ? date.getMilliseconds() / 1000 : 0),
  );
  return (
    <svg
      className={mini ? "mini" : "face"}
      viewBox="-200 -200 400 400"
      aria-label={date.toLocaleTimeString("en-GB", { timeZone: zone })}
      role="img"
    >
      <circle r="197" fill="var(--dial)" stroke="var(--line)" strokeWidth="2" />
      <circle r="188" fill="none" stroke="var(--line)" />
      {Array.from({ length: 60 }, (_, i) => (
        <line
          key={i}
          transform={"rotate(" + i * 6 + ")"}
          y1="-178"
          y2={i % 5 ? -172 : -164}
          stroke="currentColor"
          opacity={i % 5 ? 0.28 : 0.92}
          strokeWidth={i % 5 ? 1.2 : mini ? 6 : 3}
        />
      ))}
      {numbers &&
        !mini &&
        Array.from({ length: 12 }, (_, i) => (
          <text
            key={i}
            x={143 * Math.sin((i * Math.PI) / 6)}
            y={-143 * Math.cos((i * Math.PI) / 6) + 8}
            textAnchor="middle"
            fill="currentColor"
            fontWeight="500"
            fontSize="23"
          >
            {i || 12}
          </text>
        ))}
      {!mini && (
        <text
          textAnchor="middle"
          y="71"
          fontSize="10"
          letterSpacing="3"
          fill="var(--muted)"
        >
          TEMPO
        </text>
      )}
      {a.map((angle, i) =>
        i === 2 && !seconds ? null : (
          <line
            key={i}
            transform={"rotate(" + angle + ")"}
            y1={i === 2 ? 32 : 10}
            y2={[-92, -132, -169][i]}
            strokeWidth={(mini ? 2 : 1) * [10, 6, 2][i]}
            stroke={i === 2 ? "var(--accent)" : "currentColor"}
            strokeLinecap="round"
          />
        ),
      )}
      <circle r="8" fill="var(--accent)" />
      <circle r="3" fill="var(--dial)" />
    </svg>
  );
}
