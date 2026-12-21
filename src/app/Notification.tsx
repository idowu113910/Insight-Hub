import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { FiBell, FiX } from "react-icons/fi";
import { RiDeleteBin6Line } from "react-icons/ri";
import clock from "../assets/time.svg";
import check from "../assets/mark.svg";
import yellow from "../assets/yellow color.svg";
import { useRefreshState } from "../layout/useRefreshState";

type Tag = "high" | "pending" | "resolved";
type Filter = "all" | Tag;

type AlertItem = {
  id: number;
  title: string;
  description: string;
  icon: string;
  unread: boolean; // unread alerts show the blue dot and a dark title
  tags: Tag[]; // which tabs the alert appears under (besides "All")
};

// Sample alerts: replace with the real ones from your backend.
const initialAlerts: AlertItem[] = [
  {
    id: 1,
    title: "Usage spike detected in region west",
    description:
      "There was a 30% increase in data processing volume compared to the previous hours.",
    icon: clock,
    unread: true,
    tags: ["high", "pending"],
  },
  {
    id: 2,
    title: "Scheduled Maintenance",
    description:
      "A scheduled maintenance is complete and system is fully operational.",
    icon: check,
    unread: false,
    tags: ["resolved"],
  },
  {
    id: 3,
    title: "Unusual login detected",
    description: "We detected an usual login detected from IP: 123.543.7899",
    icon: clock,
    unread: false,
    tags: ["high", "pending"],
  },
  {
    id: 4,
    title: "High error rate in Batch processing",
    description:
      "The error rate of batch processing has exceeded the threshold of 5%.",
    icon: yellow,
    unread: true,
    tags: ["high"],
  },
];

// The counts in the tab labels come from the design. Replace them with real
// numbers when your alerts come from a backend.
const tabs: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "high", label: "High priority ( 8 )" },
  { value: "pending", label: "Pending ( 4 )" },
  { value: "resolved", label: "Resolved ( 4 )" },
];

type NotificationBellProps = {
  // Called when "View all alerts" is clicked (the screen closes as well)
  onViewAll?: () => void;
};

// The bell button plus the Alerts screen it opens.
// Put <NotificationBell /> in ANY header (phone bar, tablet bar, desktop bar):
// it works the same everywhere, because the screen is drawn straight onto the
// page body, so no parent layout, overflow or animation can hide or clip it.
//   - phones: the screen slides in and fills the whole display
//   - 768px and up: it is a 480px card right under the bell
// It closes with the X button, the Escape key, a tap outside the card (768px
// and up), or a change of page.
// Remembers that the panel is open, so a refresh brings it back. The prefix
// matches useRefreshState, so logging out clears it too.
const OPEN_KEY = "insightshub-view:bell-open";

const NotificationBell = ({ onViewAll }: NotificationBellProps) => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useRefreshState<Filter>("bell-filter", "all");
  const [alerts, setAlerts] = useState(initialAlerts);
  const [pos, setPos] = useState({ top: 64, right: 16 });
  const bellRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = () => setOpen(false);

  // Close after moving to another page. This is done while rendering, which
  // is the React-recommended way (no state is set inside an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Works out where the card goes: right under the bell (768px and up)
  const place = useCallback(() => {
    const rect = bellRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      top: rect.bottom + 8,
      right: Math.max(window.innerWidth - rect.right, 16),
    });
  }, []);

  const openAlerts = () => {
    place();
    setOpen(true);
  };

  // Reopen after a refresh. Only the bell that is on screen does this, because
  // a page can hold more than one (phone, tablet and desktop bars).
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        if (window.sessionStorage.getItem(OPEN_KEY) !== "yes") return;
      } catch {
        return; // storage blocked
      }
      if (!bellRef.current?.getBoundingClientRect().width) return;
      place();
      setOpen(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [place]);

  // A refresh skips the cleanup, so the note stays. Closing the panel or
  // leaving the page runs it and removes the note.
  useEffect(() => {
    if (!open) return;
    try {
      window.sessionStorage.setItem(OPEN_KEY, "yes");
    } catch {
      return;
    }
    return () => window.sessionStorage.removeItem(OPEN_KEY);
  }, [open]);

  // Makes the bell work on EVERY page. Some pages put a transparent layer
  // over the top bar (a hero, a sticky header, an animated wrapper), which
  // swallows the click before it reaches the bell. This listens at the very
  // top of the page, before any layer can stop the click, and opens the
  // screen when the click lands on the bell's spot.
  useEffect(() => {
    const onClickAnywhere = (e: MouseEvent) => {
      const bell = bellRef.current;
      if (!bell || open) return;

      const target = e.target as Element | null;
      if (target && bell.contains(target)) return; // the bell handles it
      // Leave clicks inside another popup or dialog alone
      if (target?.closest('[role="dialog"], [aria-modal="true"]')) return;

      const rect = bell.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return; // bell is hidden

      const onBell =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (onBell) {
        e.preventDefault();
        e.stopPropagation();
        place();
        setOpen(true);
      }
    };

    window.addEventListener("click", onClickAnywhere, true);
    return () => window.removeEventListener("click", onClickAnywhere, true);
  }, [open, place]);

  // While open: keep the card under the bell when the window changes, close
  // with Escape, put the focus on the close button, and give it back to the
  // bell afterwards. On phones the page behind is stopped from scrolling.
  useEffect(() => {
    if (!open) return;

    const bell = bellRef.current;
    const previousOverflow = document.body.style.overflow;
    if (window.matchMedia("(max-width: 767.98px)").matches) {
      document.body.style.overflow = "hidden";
    }
    // Wait a moment: the screen is still invisible at this exact instant
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      bell?.focus();
    };
  }, [open, place]);

  const visible = alerts.filter(
    (a) => filter === "all" || a.tags.includes(filter),
  );
  const hasUnread = alerts.some((a) => a.unread);

  const markRead = (id: number) =>
    setAlerts((list) =>
      list.map((a) => (a.id === id ? { ...a, unread: false } : a)),
    );
  const markAllRead = () =>
    setAlerts((list) => list.map((a) => ({ ...a, unread: false })));
  const remove = (id: number) =>
    setAlerts((list) => list.filter((a) => a.id !== id));

  return (
    <>
      {/* Bell: a 32px rounded square with a light border. "relative z-10"
          lifts it above neighbouring elements that could cover it. */}
      <button
        ref={bellRef}
        type="button"
        aria-label="Notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={openAlerts}
        className="relative z-10 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E7F0F8] bg-white text-[#121212]"
      >
        <FiBell size={16} aria-hidden="true" className="pointer-events-none" />
        {hasUnread && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 right-1 size-1.5 rounded-full bg-[#1890FF]"
          />
        )}
      </button>

      {createPortal(
        <div
          aria-hidden={!open}
          className={`fixed inset-0 z-[1000] transition-[visibility] duration-300 ${
            open ? "visible" : "invisible"
          }`}
        >
          {/* Outside the card: tapping it closes the screen (768px and up).
              It is not dimmed, matching the design. */}
          <div onClick={close} className="absolute inset-0 hidden md:block" />

          {/* The screen itself.
              Phones: fills the display and slides in from the right.
              768px and up: a card under the bell that fades and drops in. */}
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="alerts-title"
            style={
              {
                "--pop-top": `${pos.top}px`,
                "--pop-right": `${pos.right}px`,
              } as CSSProperties
            }
            className={`geist absolute inset-0 overflow-y-auto bg-white p-6 text-[#121212] transition-[transform,opacity] duration-300 ease-out md:inset-auto md:top-(--pop-top) md:right-(--pop-right) md:max-h-[calc(100dvh-5rem)] md:w-120 md:max-w-[calc(100vw-2rem)] md:rounded-3xl md:border md:border-[#E7F0F8] md:shadow-[0_4px_16px_#040C4214] ${
              open
                ? "translate-x-0 md:translate-y-0 md:opacity-100"
                : "translate-x-full md:translate-x-0 md:-translate-y-2 md:opacity-0"
            }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2
                  id="alerts-title"
                  className="text-[20px] font-medium leading-7 text-[#121212]"
                >
                  Alerts
                </h2>
                <p className="text-[12px] font-normal leading-4 text-[#73818C]">
                  Monitor performance metrics, trends, and insights in real
                  time.
                </p>
              </div>

              <button
                ref={closeRef}
                type="button"
                aria-label="Close notifications"
                onClick={close}
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E7F0F8] bg-white text-[#121212]"
              >
                <FiX size={18} aria-hidden="true" />
              </button>
            </div>

            {/* Tabs */}
            <div className="mt-6 flex flex-wrap gap-1.25">
              {tabs.map((tab) => {
                const selected = filter === tab.value;

                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setFilter(tab.value)}
                    aria-pressed={selected}
                    className={`h-8 cursor-pointer whitespace-nowrap rounded-lg border px-3 text-[14px] font-normal ${
                      selected
                        ? "border-[#1890FF] bg-[#1890FF] text-white"
                        : "border-[#E7F0F8] bg-[#F8FAFC] text-[#73818C]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Alerts */}
            <ul className="mt-4">
              {visible.map((alert) => (
                <li
                  key={alert.id}
                  className="flex items-center gap-4 border-b border-[#E7F0F8] py-4"
                >
                  <img src={alert.icon} alt="" className="size-6 shrink-0" />

                  <div className="min-w-0 flex-1">
                    <h3
                      className={`text-[14px] font-normal leading-5 ${
                        alert.unread ? "text-[#121212]" : "text-[#73818C]"
                      }`}
                    >
                      {alert.title}
                    </h3>
                    <p className="text-[12px] font-normal leading-5.5 text-[#73818C]">
                      {alert.description}
                    </p>
                  </div>

                  {/* Blue dot for unread alerts (keeps its space when hidden) */}
                  <span
                    aria-hidden="true"
                    className={`-mx-2 mb-11 size-1.25 shrink-0 self-center rounded-full ${
                      alert.unread ? "bg-[#1890FF]" : "bg-transparent"
                    }`}
                  />

                  <div className="flex shrink-0 items-center gap-4">
                    <button
                      type="button"
                      onClick={() => markRead(alert.id)}
                      className="h-8 w-14.5 cursor-pointer rounded-lg border border-[#E7F0F8] bg-[#1890FF] px-3 text-[14px] font-normal text-white"
                    >
                      Read
                    </button>

                    <button
                      type="button"
                      onClick={() => remove(alert.id)}
                      aria-label={`Delete alert: ${alert.title}`}
                      className="flex cursor-pointer items-center justify-center text-[#121212]"
                    >
                      <RiDeleteBin6Line aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}

              {visible.length === 0 && (
                <li className="py-10 text-center text-[14px] font-normal text-[#73818C]">
                  No alerts here.
                </li>
              )}
            </ul>

            {/* Footer */}
            <div className="mt-6 flex items-center justify-between pb-[env(safe-area-inset-bottom)]">
              <button
                type="button"
                onClick={markAllRead}
                className="h-8 cursor-pointer whitespace-nowrap rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212]"
              >
                Mark all as read
              </button>

              <button
                type="button"
                onClick={() => {
                  close();
                  onViewAll?.();
                }}
                className="cursor-pointer text-[14px] font-medium text-[#1890FF]"
              >
                View all alerts
              </button>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
};

export default NotificationBell;
