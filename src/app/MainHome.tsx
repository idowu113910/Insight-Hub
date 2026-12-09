import { IoIosLink } from "react-icons/io";
import { FiBell, FiMoreHorizontal, FiSidebar } from "react-icons/fi";
import vol from "../assets/volume.svg";
import c2 from "../assets/chart 2.svg";
import profile from "../assets/flash.svg";
import people from "../assets/friends.svg";
import dollar from "../assets/dollar sign 2.svg";
import heart from "../assets/heart.svg";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { GoCheck, GoChevronDown } from "react-icons/go";
import { IoIosSearch } from "react-icons/io";
import { LuArrowUpDown, LuDownload } from "react-icons/lu";
import ex from "../assets/export.svg";
import { LuUpload } from "react-icons/lu";
import { readConnected, saveConnected } from "../parts/Connection";

const ranges = [
  {
    label: "Last 7 days",
    xLabels: ["Mon", "Tues", "Wed", "Thurs", "Fri", "Sat", "Sun"],
    current: [77.6, 79.9, 71.4, 73.1, 74.4, 76.2, 78.8],
    previous: [70.8, 79.2, 79.0, 78.9, 78.5, 78.2, 80.6],
  },
  {
    label: "Last 30 days",
    xLabels: ["Week 1", "Week 2", "Week 3", "Week 4"],
    current: [74, 78, 72, 80],
    previous: [70, 73, 76, 75],
  },
  {
    label: "Last 90 days",
    xLabels: ["Month 1", "Month 2", "Month 3"],
    current: [72, 77, 83],
    previous: [68, 74, 79],
  },
];

// The numbers on the left, and the range the chart covers (in thousands)
const Y_LABELS = [90, 80, 70, 60];
const Y_MAX = 100;
const Y_MIN = 55;

// The first and last point sit this far in from the edges (in %), so the
// first and last day names are never cut off
const X_START = 6;
const X_END = 94;

type Point = [number, number]; // x and y, both in % of the chart area

// Before the data is connected, both lines rest flat on the 60k level
const FLAT_Y = ((Y_MAX - 60) / (Y_MAX - Y_MIN)) * 100;

// Turns values like 77.6 into positions on the chart. `progress` goes from 0
// to 1: at 0 every point sits on the flat line, at 1 every point is in place.
// The points rise one after the other from left to right, so the line looks
// like it is being drawn.
const toPoints = (values: number[], progress = 1): Point[] =>
  values.map((value, i) => {
    const last = Math.max(values.length - 1, 1);
    const target = ((Y_MAX - value) / (Y_MAX - Y_MIN)) * 100;
    const local = Math.min(Math.max(progress * 1.6 - (i / last) * 0.6, 0), 1);
    return [
      X_START + (i * (X_END - X_START)) / last,
      FLAT_Y + (target - FLAT_Y) * local,
    ];
  });

// Straight segments (used for the dashed line)
const linePath = (points: Point[]) =>
  "M" + points.map(([x, y]) => `${x} ${y}`).join(" L");

// A smooth curve through the points (used for the solid line)
const smoothPath = (points: Point[]) => {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    d +=
      ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}` +
      ` ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}` +
      ` ${p2[0]} ${p2[1]}`;
  }
  return d;
};

/* ---------------------------- Data Distribution ---------------------------- */

interface UsageSegment {
  id: string;
  label: string;
  target: number; // the percentage it counts up to once connected
  color: string;
  preview: number; // how much of the ring it fills before connecting
}

// Listed in legend order: User data, Analytics (row 1), System Logs, API Calls (row 2).
// The targets are sample numbers (they add up to 52): your backend sends the real ones.
const usageSegments: UsageSegment[] = [
  {
    id: "user",
    label: "User data",
    target: 10,
    color: "#73818C",
    preview: 0.19,
  },
  {
    id: "analytics",
    label: "Analytics",
    target: 17,
    color: "#E11D48",
    preview: 0.33,
  },
  {
    id: "logs",
    label: "System Logs",
    target: 6,
    color: "#D9534F",
    preview: 0.12,
  },
  {
    id: "api",
    label: "API Calls",
    target: 19,
    color: "#1F6E3D",
    preview: 0.26,
  },
];

// The number in the middle of the ring: the sum of all the targets (52)
const USAGE_TOTAL = usageSegments.reduce((sum, s) => sum + s.target, 0);

const DONUT_R = 57;
const DONUT_C = 2 * Math.PI * DONUT_R; // length of the full ring
const DONUT_GAP = 0.004; // the small gap between arcs (share of the ring)

// Works out where each arc starts and how long it is, going clockwise from
// the top. Before connecting, the preview shares draw the ring as in the
// design. Once connected, the arcs follow the real values.
const getArcs = (segments: UsageSegment[], connected: boolean) => {
  const ordered = [...segments].reverse(); // API Calls first, from the top
  const total = connected ? ordered.reduce((sum, s) => sum + s.target, 0) : 0;
  const room = 1 - DONUT_GAP * ordered.length;
  // The preview shares are stretched to fill the whole ring, with no big gap
  const previewTotal = ordered.reduce((sum, s) => sum + s.preview, 0);
  let start = DONUT_GAP / 2;

  return ordered.map((s) => {
    const share =
      total > 0 ? (s.target / total) * room : (s.preview / previewTotal) * room;
    const arc = { ...s, length: share * DONUT_C, offset: start * DONUT_C };
    start += share + DONUT_GAP;
    return arc;
  });
};

// Table columns (shown from 768px up)
const tableColumns = ["ID", "Source", "Type", "Time", "Status", "Actions"];

/* ------------------------------ Dashboard data ------------------------------ */
// All of this is sample data. It comes from your backend once it is connected.

// How long the numbers, the chart and the ring take to fill in (seconds)
const COUNT_TIME = 1.6;

interface StatCard {
  id: number;
  title: string;
  idle: string; // what shows before connecting
  to: number; // what it counts up to
  format: (n: number) => string;
  change: string;
  icon: string;
}

const stats: StatCard[] = [
  {
    id: 1,
    title: "Total Records",
    idle: "0",
    to: 123563,
    format: (n) => Math.round(n).toLocaleString("en-US"),
    change: "up 0% this month",
    icon: vol,
  },
  {
    id: 2,
    title: "Processing Speed",
    idle: "0",
    to: 2.5,
    format: (n) => n.toFixed(1),
    change: "up 0% this month",
    icon: profile,
  },
  {
    id: 3,
    title: "Active Users",
    idle: "0",
    to: 6563,
    format: (n) => Math.round(n).toString(),
    change: "up 0% this month",
    icon: people,
  },
  {
    id: 4,
    title: "Total Revenue",
    idle: "$0",
    to: 124,
    format: (n) => `$${Math.round(n)}k`,
    change: "up 0% this month",
    icon: dollar,
  },
  {
    id: 5,
    title: "System Health",
    idle: "0",
    to: 98.4,
    format: (n) => `${n.toFixed(1)}%`,
    change: "up 0% this month",
    icon: heart,
  },
];

// Sample rows for the Recent Data Activity table
const activityRows = Array.from({ length: 10 }, () => ({
  id: "#12456",
  source: "API Integration",
  type: "User Data",
  time: "2 hours ago",
  status: "Processed",
}));

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Shows `idle`, then counts from 0 up to `to` once `active` turns true
const CountUp = ({
  active,
  animate,
  idle,
  to,
  format,
}: {
  active: boolean;
  animate: boolean; // false: show the final number straight away
  idle: string;
  to: number;
  format: (n: number) => string;
}) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;

    if (!animate || prefersReducedMotion()) {
      el.textContent = format(to);
      return;
    }

    const counter = { value: 0 };
    const tween = gsap.to(counter, {
      value: to,
      duration: COUNT_TIME,
      ease: "power2.out",
      onUpdate: () => {
        el.textContent = format(counter.value);
      },
    });
    return () => {
      tween.kill();
    };
  }, [active, animate, to, format]);

  return <span ref={ref}>{idle}</span>;
};

// This page renders inside DashboardLayout, which already provides the sidebar,
// the page background and the wrapper around <Outlet />. So this component
// only holds the top bar and the page body.
const MainHome = () => {
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Turns true when Connect is clicked: the dashboard comes alive
  // (remembered across refreshes)
  const [connected, setConnected] = useState(readConnected);
  // True only when Connect was just clicked, so the animations play then and
  // not again after a refresh
  const [justConnected, setJustConnected] = useState(false);
  // 0 to 1 while the chart and the ring fill in (already 1 after a refresh)
  const [progress, setProgress] = useState(() => (readConnected() ? 1 : 0));
  const [page, setPage] = useState(1);

  const range = ranges[selected];
  const currentPoints = toPoints(range.current, progress);
  const previousPoints = toPoints(range.previous, progress);

  // Data Distribution donut
  const arcs = getArcs(usageSegments, connected);
  // How much of the ring is drawn: all of it before connecting, then it sweeps
  // round clockwise as the numbers count up
  const sweep = connected ? progress : 1;

  // Tapping outside the list, or pressing Escape, closes it
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Page open: everything arrives together in about a second. The top bar
  // drops in from above and the cards rise into place one after another with
  // a small stagger. (The sidebar now lives in DashboardLayout.)
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-open]", {
        autoAlpha: 0,
        y: (_: number, el: HTMLElement) =>
          el.dataset.open === "top" ? -18 : 22,
        scale: (_: number, el: HTMLElement) => (el.dataset.open ? 1 : 0.98),
        duration: 0.7,
        ease: "power3.out",
        stagger: 0.05,
        clearProps: "transform,opacity,visibility",
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  // Connect clicked: the chart draws, the ring fills and the table rows slide
  // in. (The numbers count up inside <CountUp />.)
  useEffect(() => {
    if (!connected) return;

    // After a refresh, or with reduced motion, show everything straight away
    if (!justConnected || prefersReducedMotion()) {
      setProgress(1);
      return;
    }

    const ctx = gsap.context(() => {
      const state = { p: 0 };
      gsap.to(state, {
        p: 1,
        duration: COUNT_TIME,
        ease: "power2.inOut",
        onUpdate: () => setProgress(state.p),
      });

      gsap.from("[data-row]", {
        autoAlpha: 0,
        y: 14,
        duration: 0.45,
        ease: "power2.out",
        stagger: 0.05,
        delay: 0.2,
        clearProps: "transform,opacity,visibility",
      });

      gsap.from("[data-connected]", {
        autoAlpha: 0,
        duration: 0.5,
        delay: 0.3,
        clearProps: "opacity,visibility",
      });
    }, rootRef);

    return () => ctx.revert();
  }, [connected, justConnected]);

  const connect = () => {
    // TODO: start your real connection here, and only run the lines below once
    // it succeeds. Ask your backend whether the user is connected on load
    // instead of using saveConnected().
    saveConnected();
    setJustConnected(true);
    setConnected(true);
  };

  return (
    // No background or flex here: DashboardLayout already sets the pale
    // grey-blue background and places the sidebar beside this page.
    <div ref={rootRef}>
      {/* Top bar: full width, 56px tall, with a thin line under it */}
      <header
        data-open="top"
        className="flex h-14 w-full items-center justify-between gap-4 border-b border-[#E7F0F8] bg-white px-4"
      >
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            aria-label="Toggle sidebar"
            className="flex shrink-0 cursor-pointer items-center justify-center text-[#121212]"
          >
            <FiSidebar size={18} aria-hidden="true" />
          </button>

          {/* The faint vertical line between the icon and the title */}
          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-[#E7F0F8]" />

          <div className="flex min-w-0 flex-col">
            <h4 className="truncate text-[14px] font-medium leading-5 text-[#171A1C]">
              Dashboard
            </h4>

            <p className="truncate text-[12px] font-normal leading-4 text-[#73818C]">
              Monitor your data and performance metrics
            </p>
          </div>
        </div>

        {/* Bell: a 32px rounded square with a light border */}
        <button
          type="button"
          aria-label="Notifications"
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E7F0F8] bg-white text-[#121212]"
        >
          <FiBell size={16} aria-hidden="true" />
        </button>
      </header>

      {/* Start of the page body: the big "Dashboard" heading under the bar */}
      <main className="px-4 pt-5 md:px-6 md:pt-6">
        {/* Heading, with the Connect button under it on phones and on the right from tablet up */}
        <div
          data-open
          className="flex flex-col md:flex-row md:items-center md:justify-between"
        >
          <h1 className="text-[24px] font-medium leading-8 text-[#121212]">
            Dashboard
          </h1>

          {/* Gone once connected */}
          {!connected && (
            <button
              type="button"
              onClick={connect}
              className="mt-4 flex h-8 w-25 cursor-pointer items-center gap-2.25 rounded-lg border border-[#0050B3] bg-[#1890FF] px-3 py-1.25 text-white hover:bg-[#096DD9] md:mt-0"
            >
              <IoIosLink aria-hidden="true" />
              <span className="text-[14px] font-normal">Connect</span>
            </button>
          )}
        </div>

        <div className="min-h-dvh w-full bg-[#F1F4F8] md:min-h-0">
          <div className="pt-5 pb-8 md:pt-0">
            {/* The 5 cards: stacked on phones, 2 per row on tablets, 5 in a row on desktop */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
              {stats.map((stat) => (
                <div
                  key={stat.id}
                  data-open
                  className="border border-[#E7F0F8] p-3 gap-2.25 h-26 bg-white rounded-2xl w-full"
                >
                  <div className="flex justify-between">
                    <h2 className="font-normal text-[14px] text-[#52647A]">
                      {stat.title}
                    </h2>

                    <img src={stat.icon} alt="" className="w-5.75 h-5.75" />
                  </div>

                  <p className="font-medium text-[#121212] text-[20px] mt-2">
                    <CountUp
                      active={connected}
                      animate={justConnected}
                      idle={
                        connected && !justConnected
                          ? stat.format(stat.to)
                          : stat.idle
                      }
                      to={stat.to}
                      format={stat.format}
                    />
                  </p>

                  <div className="flex gap-1">
                    <p className="text-[#73818C] font-normal text-[12px]">
                      {stat.change}
                    </p>

                    <img src={c2} alt="" />
                  </div>
                </div>
              ))}
            </div>

            {/* Phone: one column of cards with the headings outside them.
                Tablet: the headings move inside the cards, one card per row.
                Desktop (1280px+): Performance Trends and Data Distribution
                sit side by side. */}
            <div className="md:mt-4 md:grid md:gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
              <div className="min-w-0">
                <h4
                  data-open
                  className="mt-5 text-[14px] font-medium text-[#121212] md:hidden"
                >
                  Performance Trends
                </h4>

                {/* Chart card: 24px of padding all round on phones, 16px from tablet up */}
                <section
                  data-open
                  className="mt-5 rounded-2xl border border-[#E7F0F8] bg-white p-6 md:mt-0 md:p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="hidden text-[14px] font-medium leading-5 text-[#121212] md:block">
                      Performance Trends
                    </h4>

                    {/* Range dropdown */}
                    <div ref={menuRef} className="relative w-fit">
                      <button
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={open}
                        onClick={() => setOpen((prev) => !prev)}
                        className="flex h-8 cursor-pointer items-center gap-3 rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212]"
                      >
                        {range.label}
                        <GoChevronDown
                          aria-hidden="true"
                          className={`size-3.5 transition-transform duration-200 ${
                            open ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {/* The list slides down and fades in, and slides back up when closed */}
                      <ul
                        role="listbox"
                        aria-label="Time range"
                        className={`absolute top-full left-0 z-20 mt-1.5 w-40 origin-top rounded-xl border border-[#E7F0F8] bg-white p-1.5 shadow-[0_8px_24px_#040C4214] transition-[opacity,transform,visibility] duration-200 ease-out ${
                          open
                            ? "visible translate-y-0 opacity-100"
                            : "pointer-events-none invisible -translate-y-2 opacity-0"
                        }`}
                      >
                        {ranges.map((item, index) => (
                          <li
                            key={item.label}
                            role="option"
                            aria-selected={index === selected}
                            onClick={() => {
                              setSelected(index);
                              setOpen(false);
                            }}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] hover:bg-[#F1F4F8] ${
                              index === selected
                                ? "text-[#1890FF]"
                                : "text-[#121212]"
                            }`}
                          >
                            {item.label}
                            {index === selected && (
                              <GoCheck aria-hidden="true" className="size-4" />
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Chart: the numbers stay fixed on the left. On phones the lines
                      run past the card's right edge and can be swiped sideways;
                      from tablet width up everything fits. */}
                  <div className="mt-5 flex md:mt-4">
                    {/* Numbers on the left */}
                    <div className="relative h-[274px] w-[30px] shrink-0 md:h-[240px]">
                      {Y_LABELS.map((value) => (
                        <span
                          key={value}
                          className="absolute left-0 -translate-y-1/2 text-[14px] font-normal leading-5 text-[#73818C]"
                          style={{
                            top: `${((Y_MAX - value) / (Y_MAX - Y_MIN)) * 100}%`,
                          }}
                        >
                          {value}k
                        </span>
                      ))}
                    </div>

                    {/* -mr-6 lets the lines run right to the card's edge on phones */}
                    <div className="-mr-6 min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] md:mr-0 [&::-webkit-scrollbar]:hidden">
                      <div className="w-full min-w-[400px] md:min-w-0">
                        {/* Lines */}
                        <div className="relative h-[274px] md:h-[240px]">
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="absolute inset-0 h-full w-full overflow-visible"
                            role="img"
                            aria-label="Performance trends chart"
                          >
                            {/* Fine dashed line */}
                            <path
                              d={linePath(previousPoints)}
                              fill="none"
                              stroke="#121212"
                              strokeWidth="1"
                              strokeDasharray="2 2"
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                            />

                            {/* Thin solid line, with no shadow or fill under it */}
                            <path
                              d={smoothPath(currentPoints)}
                              fill="none"
                              stroke="#121212"
                              strokeWidth="1.3"
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                            />
                          </svg>
                        </div>

                        {/* Day names under the lines */}
                        <div className="relative mt-2 h-5">
                          {range.xLabels.map((label, index) => (
                            <span
                              key={label}
                              className="absolute -translate-x-1/2 whitespace-nowrap text-[14px] font-normal leading-5 text-[#73818C]"
                              style={{ left: `${currentPoints[index][0]}%` }}
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              <div className="min-w-0">
                <h2
                  data-open
                  className="mt-6 text-[14px] font-medium text-[#121212] md:hidden"
                >
                  Data Distribution
                </h2>

                {/* Donut with the figure in the middle, then the two-column legend */}
                <section
                  data-open
                  className="mt-6 w-full rounded-2xl border border-[#E7F0F8] bg-white px-4 pt-6.5 pb-7 md:mt-0 md:pt-4 md:pb-4"
                >
                  <h2 className="hidden text-[14px] font-medium leading-5 text-[#121212] md:block">
                    Data Distribution
                  </h2>

                  <div className="relative mx-auto size-30 md:mt-13 md:size-37.5">
                    <svg
                      viewBox="0 0 120 120"
                      className="size-full -rotate-90"
                      role="img"
                      aria-label="Data usage breakdown"
                    >
                      {arcs.map((arc) => {
                        // Only the part of the arc the sweep has reached
                        const visible = Math.max(
                          0,
                          Math.min(arc.length, sweep * DONUT_C - arc.offset),
                        );
                        return (
                          <circle
                            key={arc.id}
                            cx="60"
                            cy="60"
                            r={DONUT_R}
                            fill="none"
                            stroke={arc.color}
                            strokeWidth="5"
                            strokeDasharray={`${visible} ${DONUT_C}`}
                            strokeDashoffset={-arc.offset}
                          />
                        );
                      })}
                    </svg>

                    <span className="absolute inset-0 flex items-center justify-center text-[28px] font-normal leading-none md:text-[32px] text-[#121212]">
                      {Math.round(USAGE_TOTAL * progress)}%
                    </span>
                  </div>

                  {/* Legend: User data and Analytics on the first row,
                      System Logs and API Calls on the second */}
                  <ul className="mt-11 grid grid-cols-[7fr_4fr] gap-x-2 gap-y-1 md:mt-13 md:grid-cols-2 md:px-1">
                    {usageSegments.map((segment) => (
                      <li
                        key={segment.id}
                        className="flex min-w-0 items-center gap-1.5 md:even:justify-end"
                      >
                        <span
                          aria-hidden="true"
                          className="size-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: segment.color }}
                        />
                        <p className="whitespace-nowrap text-[12px] font-normal leading-4.5 text-[#121212]">
                          {segment.label}:{" "}
                          {Math.round(segment.target * progress)}%
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>

            <h3
              data-open
              className="mt-6 text-[14px] font-medium text-[#121212] md:hidden"
            >
              Recent Data Activity
            </h3>

            {/* On tablet and desktop the heading moves inside the card, beside the search */}
            <div
              data-open
              className={`mt-6 w-full rounded-3xl border border-[#E7F0F8] bg-white p-6 md:mt-4 md:rounded-2xl ${
                connected
                  ? "md:py-6"
                  : "min-h-138.25 gap-2.5 md:min-h-0 md:py-15"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                <h3 className="hidden text-[14px] font-medium text-[#121212] md:block">
                  Recent Data Activity
                </h3>

                <div className="flex w-full items-center gap-5 md:w-auto">
                  <div className="relative w-full max-w-73.75 md:w-69.5">
                    <IoIosSearch
                      aria-hidden="true"
                      className="absolute top-2 ml-2 text-[#73818C]"
                    />

                    <input
                      type="text"
                      placeholder="Search"
                      aria-label="Search"
                      className="block h-8 w-full rounded-lg border border-[#E7F0F8] px-8 py-1.25 text-[14px] font-normal placeholder:text-[#73818C]"
                    />
                  </div>

                  {/* Tablet and desktop: Export sits beside the search */}
                  {connected && (
                    <button
                      data-connected
                      type="button"
                      className="hidden h-8 shrink-0 cursor-pointer items-center gap-2.5 rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white hover:bg-[#096DD9] md:flex"
                    >
                      Export
                      <LuDownload aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Table header. Phone: ID and Source only. Tablet and desktop: all
                  six columns, and the table scrolls sideways if the card is too
                  narrow instead of squashing. */}
              <div className="mt-6 overflow-x-auto">
                <div className="md:min-w-[900px]">
                  <div className="grid grid-cols-2 border border-[#F0F5FF] bg-[#F8FAFC] md:grid-cols-6">
                    {tableColumns.map((column, index) => (
                      <div
                        key={column}
                        className={`items-center justify-between px-4 py-3 md:px-3 ${
                          index >= 2 ? "hidden md:flex" : "flex"
                        }`}
                      >
                        <p className="text-[14px] font-medium text-[#171A1C]">
                          {column}
                        </p>
                        <LuArrowUpDown
                          aria-hidden="true"
                          className={index === 1 ? "hidden md:block" : ""}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Rows: sample data, only after Connect. 5 on phones, 10 from tablet up. */}
                  {connected &&
                    activityRows.map((row, index) => (
                      <div
                        key={index}
                        data-row
                        className={`grid-cols-2 items-center border-b border-[#E7F0F8] md:grid-cols-6 ${
                          index >= 5 ? "hidden md:grid" : "grid"
                        }`}
                      >
                        <p className="px-4 py-4 text-[14px] leading-5 text-[#121212] md:px-3">
                          {row.id}
                        </p>
                        <p className="px-4 py-4 text-[14px] leading-5 text-[#121212] md:px-3">
                          {row.source}
                        </p>
                        <p className="hidden px-3 py-4 text-[14px] leading-5 text-[#121212] md:block">
                          {row.type}
                        </p>
                        <p className="hidden px-3 py-4 text-[14px] leading-5 text-[#121212] md:block">
                          {row.time}
                        </p>
                        <div className="hidden px-3 py-4 md:block">
                          <span className="inline-block rounded-md bg-[#E9F7EE] px-2 py-0.5 text-[12px] font-normal leading-5 text-[#237A3B]">
                            {row.status}
                          </span>
                        </div>
                        <div className="hidden px-3 py-3 md:block">
                          <button
                            type="button"
                            aria-label="Row actions"
                            className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#121212] hover:bg-[#F1F4F8]"
                          >
                            <FiMoreHorizontal aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Phone: Export sits at the bottom of the card */}
              {connected && (
                <button
                  data-connected
                  type="button"
                  className="mt-6 flex h-8 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white hover:bg-[#096DD9] md:hidden"
                >
                  Export
                  <LuDownload aria-hidden="true" />
                </button>
              )}

              {/* Before connecting: the empty state */}
              {!connected && (
                <>
                  <div className="mt-6 flex flex-col items-center justify-center gap-2 text-center">
                    <img src={ex} alt="" className="h-45 w-45" />

                    <p className="text-[14px] font-normal text-[#73818C]">
                      No data available yet. Upload files or sync your data
                      source to get started.
                    </p>
                  </div>

                  {/* Buttons: stacked on phones, side by side from tablet up */}
                  <div className="mt-6 flex flex-col items-center gap-4 md:flex-row md:justify-center md:gap-5">
                    <button
                      type="button"
                      className="flex h-8 w-31.25 cursor-pointer items-center gap-2.5 rounded-lg border border-[#E7F0F8] bg-white px-3 py-1.25 hover:bg-[#F8FAFC]"
                    >
                      <span className="whitespace-nowrap text-[14px] font-normal text-[#121212]">
                        Upload Now
                      </span>
                      <LuUpload aria-hidden="true" className="mt-0.5" />
                    </button>

                    <button
                      type="button"
                      onClick={connect}
                      className="flex h-8 w-full max-w-73.25 cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-white hover:bg-[#096DD9] md:w-auto"
                    >
                      <IoIosLink aria-hidden="true" />
                      <span className="text-[14px] font-normal">
                        Connect a data source
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Pagination: only after Connect. The pages are sample numbers. */}
            {connected && (
              <div
                data-connected
                className="mt-4 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  className="hidden h-8 cursor-pointer items-center gap-3 rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212] md:flex"
                >
                  10/page
                  <GoChevronDown aria-hidden="true" className="size-3.5" />
                </button>

                <nav
                  aria-label="Pagination"
                  className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-end"
                >
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-8 cursor-pointer rounded-lg bg-white px-3 text-[14px] font-normal text-[#121212] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="md:hidden">Prev</span>
                    <span className="hidden md:inline">Previous</span>
                  </button>

                  {[1, 2, 3, 4, "…", 10].map((item) =>
                    item === "…" ? (
                      <span
                        key="dots"
                        aria-hidden="true"
                        className="px-2 text-[14px] text-[#121212]"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        aria-current={page === item ? "page" : undefined}
                        onClick={() => setPage(item as number)}
                        className={`h-8 min-w-8 cursor-pointer rounded-lg px-2 text-[14px] font-normal ${
                          item === 4 ? "hidden md:block" : ""
                        } ${
                          page === item
                            ? "border border-[#1890FF] bg-white text-[#1890FF]"
                            : "bg-white text-[#121212]"
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={page === 10}
                    onClick={() => setPage((p) => Math.min(10, p + 1))}
                    className="h-8 cursor-pointer rounded-lg bg-white px-3 text-[14px] font-normal text-[#121212] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default MainHome;
