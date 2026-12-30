"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import "@fontsource-variable/pixelify-sans";
import "@fontsource-variable/jetbrains-mono";

// Game font for titles, code font for numbers and everything else
const GAME = { fontFamily: "'Pixelify Sans Variable', monospace" };
const CODE = "'JetBrains Mono Variable', monospace";

type Session = { id: number; created_at: string; focus_second: number };
type Live = { created_at: string; phone_here: boolean } | null;

// Change these to change the whole look.
const THEMES = {
  bloom: {
    page: "#FBE4F0",
    card: "#FFFBFE",
    ink: "#3A2150",
    quiet: "#75598A",
    line: "#EED9EE",
    soft: "#EDB9DB",
    accent: "#8E48B0",
    onAccent: "#FFFFFF",
    badge: "#E6DAF8",
    petals: ["#E77DB5", "#A66BD0", "#F2A3C9", "#8E48B0", "#D85C9E"],
    heart: "#FFE3A3",
    leaf: "#6F9A6B",
  },
  night: {
    page: "#141217",
    card: "#221E28",
    ink: "#F7EDF8",
    quiet: "#BBA9C6",
    line: "#3B3445",
    soft: "#6A3F78",
    accent: "#EC8CC6",
    onAccent: "#2B1130",
    badge: "#46305A",
    petals: ["#F08FC4", "#B884E3", "#F7B5D6", "#C79BF0", "#E26BAA"],
    heart: "#FFE3A3",
    leaf: "#7FA87B",
  },
};

// Change this if you move to another time zone.
const ZONE = "America/New_York";

const RANGES = [
  { label: "Today", days: 1 },
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
];

// "2026-12-29" for any moment, in your time zone
function dayOf(time: string | number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(new Date(time));
}

// Moves a day like "2026-12-29" back by some days
function daysBefore(day: string, count: number) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() - count);
  return date.toISOString().slice(0, 10);
}

function hourOf(time: string) {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: ZONE,
      hour: "numeric",
      hourCycle: "h23",
    }).format(new Date(time))
  );
}

function dayLabel(day: string, style: "short" | "long") {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: style,
    month: "short",
    day: "numeric",
  }).format(new Date(day + "T12:00:00Z"));
}

function hourLabel(hour: number) {
  return `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
}

// 21 -> "21s", 754 -> "12m 34s", 4000 -> "1h 6m"
function pretty(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h) return m ? `${h}h ${m}m` : `${h}h`;
  if (m) return s ? `${m}m ${s}s` : `${m}m`;
  return `${s}s`;
}

// 1476 -> "00:24:36"
function clock(seconds: number) {
  return [seconds / 3600, (seconds % 3600) / 60, seconds % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");
}

// Picks round numbers for the side of the chart
function stepFor(highest: number) {
  const steps = [10, 30, 60, 300, 600, 900, 1800, 3600, 7200, 14400];
  return steps.find((step) => highest / step <= 4) ?? 21600;
}

function add(list: Session[]) {
  return list.reduce((sum, item) => sum + item.focus_second, 0);
}

function Flower({ size, petal, heart }: { size: number; petal: string; heart: string }) {
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((turn) => (
        <path key={turn} d="M0 0C-26 -14 -22 -46 0 -46C22 -46 26 -14 0 0Z" fill={petal} transform={`rotate(${turn})`} />
      ))}
      <circle r="10" fill={heart} />
    </svg>
  );
}

// Where each flower stands inside the phone, and how tall it grows
const GARDEN = [
  { left: 50, tall: 48, size: 34 },
  { left: 24, tall: 30, size: 28 },
  { left: 77, tall: 34, size: 30 },
  { left: 37, tall: 14, size: 22 },
  { left: 64, tall: 12, size: 22 },
];

export default function Dashboard({ sessions, live, now }: { sessions: Session[]; live: Live; now: number }) {
  const router = useRouter();
  const [days, setDays] = useState(7);
  const [picked, setPicked] = useState<string | null>(null);
  const [goal, setGoal] = useState(120);
  const [tick, setTick] = useState(now);
  const [theme, setTheme] = useState<"bloom" | "night">("bloom");
  const COLOR = THEMES[theme];

  // Remember your goal and colors on this browser
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("goal"));
      if (saved) setGoal(saved);
      if (localStorage.getItem("theme") === "night") setTheme("night");
    } catch {}
  }, []);

  // Move the live clock every second
  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Ask for new data every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);

  function changeTheme() {
    const next = theme === "bloom" ? "night" : "bloom";
    setTheme(next);
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  function changeGoal(next: number) {
    const value = Math.min(480, Math.max(1, next));
    setGoal(value);
    try {
      localStorage.setItem("goal", String(value));
    } catch {}
  }

  const today = dayOf(now);
  const firstDay = daysBefore(today, days - 1);
  const inRange = sessions.filter((s) => dayOf(s.created_at) >= firstDay);
  const todayTotal = add(sessions.filter((s) => dayOf(s.created_at) === today));
  const focusing = live?.phone_here ?? false;
  const running = focusing && live ? Math.max(0, (tick - Date.parse(live.created_at)) / 1000) : 0;
  const progress = Math.min(100, ((todayTotal + running) / (goal * 60)) * 100);

  // One bar per hour for Today, one bar per day for the rest
  const bars =
    days === 1
      ? Array.from({ length: 24 }, (_, hour) => ({
          key: String(hour),
          name: hourLabel(hour),
          tick: hour % 6 === 0 ? hourLabel(hour) : "",
          total: add(inRange.filter((s) => hourOf(s.created_at) === hour)),
        }))
      : Array.from({ length: days }, (_, i) => {
          const day = daysBefore(today, days - 1 - i);
          const showTick = days === 7 || (days - 1 - i) % 7 === 0;
          return {
            key: day,
            name: dayLabel(day, "long"),
            tick: showTick ? (days === 7 ? dayLabel(day, "short").slice(0, 3) : day.slice(5).replace("-", "/")) : "",
            total: add(inRange.filter((s) => dayOf(s.created_at) === day)),
          };
        });

  const highest = Math.max(1, ...bars.map((b) => b.total));
  const step = stepFor(highest);
  const lines = Math.ceil(highest / step);
  const top = lines * step;
  const pickedBar = bars.find((b) => b.key === picked);
  const shown = picked
    ? inRange.filter((s) =>
        days === 1 ? String(hourOf(s.created_at)) === picked : dayOf(s.created_at) === picked
      )
    : inRange;

  // Days in a row with at least one session. Today still counts as open.
  const activeDays = new Set(sessions.map((s) => dayOf(s.created_at)));
  let streak = 0;
  let check = activeDays.has(today) ? today : daysBefore(today, 1);
  while (activeDays.has(check)) {
    streak++;
    check = daysBefore(check, 1);
  }

  const total = add(inRange);
  const stats = [
    { label: "Phone-free time", value: pretty(total) },
    { label: "Phone pickups", value: String(inRange.length) },
    { label: "Average session", value: pretty(inRange.length ? total / inRange.length : 0) },
    { label: "Longest session", value: pretty(Math.max(0, ...inRange.map((s) => s.focus_second))) },
    { label: "Day streak", value: String(streak) },
  ];

  const button = "rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <main className="relative min-h-screen overflow-hidden px-5 py-10 sm:px-10" style={{ fontFamily: CODE, background: COLOR.page, color: COLOR.ink, colorScheme: theme === "night" ? "dark" : "light" }}>
      <div className="pointer-events-none absolute -left-24 top-72 opacity-40"><Flower size={260} petal={COLOR.soft} heart={COLOR.heart} /></div>
      <div className="pointer-events-none absolute -right-28 -top-20 opacity-40"><Flower size={320} petal={COLOR.soft} heart={COLOR.heart} /></div>
      <div className="relative mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="flex items-center gap-3 text-4xl font-semibold" style={GAME}>
            <Flower size={40} petal={COLOR.petals[0]} heart={COLOR.heart} />
            Study Buddy
          </h1>
          <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-full p-1" style={{ background: COLOR.card }}>
            {RANGES.map((range) => (
              <button
                key={range.days}
                aria-pressed={days === range.days}
                onClick={() => {
                  setDays(range.days);
                  setPicked(null);
                }}
                className={button}
                style={days === range.days ? { background: COLOR.accent, color: COLOR.onAccent } : { color: COLOR.quiet }}
              >
                {range.label}
              </button>
            ))}
          </div>
            <button onClick={changeTheme} className={button} style={{ background: COLOR.card, color: COLOR.ink }}>
              {theme === "bloom" ? "Go dark" : "Go pink"}
            </button>
          </div>
        </header>

        <div className="mt-8 grid gap-5 md:grid-cols-[280px_1fr]">
          {/* The phone fills up and flowers grow as you get closer to your goal */}
          <section className="flex flex-col items-center rounded-3xl p-6" style={{ background: COLOR.card }}>
            {live ? (
              <p
                role="status"
                className="rounded-full px-3 py-1 text-sm font-medium"
                style={focusing ? { background: COLOR.badge, color: COLOR.ink } : { background: COLOR.page, color: COLOR.ink }}
              >
                {focusing ? "Focusing" : "Phone picked up"}
              </p>
            ) : (
              <h2 className="text-sm font-medium" style={{ color: COLOR.quiet }}>Today</h2>
            )}
            <div
              role="img"
              aria-label={`${Math.round(progress)} percent of today's goal`}
              className="relative mt-4 h-64 w-36 overflow-hidden rounded-[28px] border-4"
              style={{ borderColor: COLOR.ink, background: COLOR.page }}
            >
              <div
                className="absolute inset-x-0 bottom-0 transition-[height] duration-700 motion-reduce:transition-none"
                style={{ height: `${progress}%`, background: COLOR.soft }}
              />
              {GARDEN.map((flower, i) => {
                const grown = progress > i * 20;
                return (
                  <div
                    key={i}
                    className="absolute bottom-0 flex flex-col items-center transition-all duration-700 motion-reduce:transition-none"
                    style={{ left: `${flower.left}%`, transform: `translateX(-50%) translateY(${grown ? 0 : 100}%)`, opacity: grown ? 1 : 0 }}
                  >
                    <Flower size={flower.size} petal={COLOR.petals[i]} heart={COLOR.heart} />
                    <span className="-mt-2 w-[3px]" style={{ height: flower.tall, background: COLOR.leaf }} />
                  </div>
                );
              })}
              <div className="absolute left-1/2 top-2 h-3 w-12 -translate-x-1/2 rounded-full" style={{ background: COLOR.ink }} />
              <div className="absolute inset-x-0 top-14 flex flex-col items-center">
                <span className="text-2xl font-bold">{focusing ? clock(running) : pretty(todayTotal)}</span>
                <span className="mt-1 text-sm">{focusing ? "this session" : "today"}</span>
              </div>
            </div>
            <p className="mt-4 text-sm" style={{ color: COLOR.quiet }}>
              {pretty(todayTotal + running)} today, {Math.floor(progress)}% of goal
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button aria-label="Lower goal" onClick={() => changeGoal(goal - 15)} className="h-10 w-10 rounded-full text-lg" style={{ background: COLOR.page }}>−</button>
              <span className="min-w-24 text-center text-sm">Goal {pretty(goal * 60)}</span>
              <button aria-label="Raise goal" onClick={() => changeGoal(goal + 15)} className="h-10 w-10 rounded-full text-lg" style={{ background: COLOR.page }}>+</button>
            </div>
          </section>

          <section className="flex min-w-0 flex-col rounded-3xl p-6" style={{ background: COLOR.card }}>
            <h2 className={pickedBar ? "text-xl font-bold leading-8" : "text-2xl font-semibold"} style={pickedBar ? undefined : GAME}>{pickedBar ? pickedBar.name : "Your focus time"}</h2>
            <p className="mt-1 text-sm" style={{ color: COLOR.quiet }}>
              {pickedBar ? `${pretty(pickedBar.total)} phone-free` : "Click a bar to see its sessions"}
            </p>
            <div className="relative mt-6 h-64">
              {Array.from({ length: lines + 1 }, (_, i) => (
                <div key={i} className="absolute inset-x-0 flex items-center" style={{ bottom: `${(i / lines) * 100}%`, height: 0 }}>
                  <span className="w-12 shrink-0 pr-2 text-right text-xs tabular-nums" style={{ color: COLOR.quiet }}>{i ? pretty(i * step) : "0"}</span>
                  <span className="h-px flex-1" style={{ background: COLOR.line }} />
                </div>
              ))}
              <div className="absolute inset-y-0 left-12 right-0 flex items-end gap-[3px] sm:gap-1.5">
                {bars.map((bar) => (
                  <button
                    key={bar.key}
                    title={`${bar.name}: ${pretty(bar.total)}`}
                    aria-label={`${bar.name}: ${pretty(bar.total)}`}
                    aria-pressed={picked === bar.key}
                    onClick={() => setPicked(picked === bar.key ? null : bar.key)}
                    className="group flex h-full min-w-0 flex-1 items-end"
                  >
                    <span
                      className="block w-full rounded-t-md transition-[height,background-color] duration-300 group-hover:brightness-95 motion-reduce:transition-none"
                      style={{
                        height: bar.total ? `${Math.max(3, (bar.total / top) * 100)}%` : "3px",
                        background: !bar.total ? COLOR.line : !picked || picked === bar.key ? COLOR.accent : COLOR.soft,
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="ml-12 mt-2 flex gap-[3px] text-xs sm:gap-1.5" style={{ color: COLOR.quiet }} aria-hidden="true">
              {bars.map((bar) => (
                <span key={bar.key} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">{bar.tick}</span>
              ))}
            </div>
          </section>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 rounded-3xl p-6 sm:grid-cols-3 lg:grid-cols-5" style={{ background: COLOR.card }}>
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="text-sm" style={{ color: COLOR.quiet }}>{stat.label}</dt>
              <dd className="mt-1 text-2xl font-bold">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-5 rounded-3xl p-6" style={{ background: COLOR.card }}>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold" style={GAME}>Recent activity</h2>
            {picked && (
              <button onClick={() => setPicked(null)} className="py-2 text-sm font-medium underline underline-offset-4" style={{ color: COLOR.accent }}>
                Show all
              </button>
            )}
          </div>
          {shown.length === 0 ? (
            <p className="mt-4 text-sm" style={{ color: COLOR.quiet }}>
              No sessions here yet. Put your phone in the slot to start one.
            </p>
          ) : (
            <ul className="mt-2">
              {shown.slice(0, 12).map((s) => (
                <li key={s.id} className="flex justify-between gap-4 whitespace-nowrap border-b text-sm sm:text-base py-3 last:border-0" style={{ borderColor: COLOR.line }}>
                  <span style={{ color: COLOR.quiet }}>
                    <span className="hidden sm:inline">Picked up </span>
                    {new Date(s.created_at).toLocaleString("en-US", { timeZone: ZONE, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </span>
                  <span className="font-medium tabular-nums">{pretty(s.focus_second)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
