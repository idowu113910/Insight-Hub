import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { FiBell, FiX } from "react-icons/fi";

// Sample notifications: replace with the real ones from your backend.
// Make the array empty to see the "no notifications" message.
type NotificationItem = {
  id: number;
  title: string;
  message: string;
  time: string;
};

const notifications: NotificationItem[] = [
  {
    id: 1,
    title: "Processing completed",
    message: "Your data upload finished successfully.",
    time: "2m ago",
  },
  {
    id: 2,
    title: "New insight available",
    message: "Processing volume increased by 18% this week.",
    time: "1h ago",
  },
  {
    id: 3,
    title: "Report ready",
    message: "Your weekly analytics report is ready to view.",
    time: "Yesterday",
  },
];

// The bell button plus the notifications screen it opens.
// Put <NotificationBell /> in ANY header (phone bar, tablet bar, desktop bar):
// it works the same everywhere, because the screen is drawn straight onto the
// page body, so no parent layout, overflow or animation can hide or clip it.
//   - phones: the screen slides in and fills the whole display
//   - 768px and up: it is a 420px panel on the right, with a dimmed page behind
// It closes with the X button, the Escape key, a tap on the dimmed area, or a
// change of page.
const NotificationBell = () => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = () => setOpen(false);

  // Close after moving to another page
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While open: stop the page behind from scrolling, close with Escape, put
  // the focus on the close button, and give it back to the bell afterwards
  useEffect(() => {
    if (!open) return;

    const bell = bellRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Wait a moment: the screen is still invisible at this exact instant
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      bell?.focus();
    };
  }, [open]);

  return (
    <>
      {/* Bell: a 32px rounded square with a light border */}
      <button
        ref={bellRef}
        type="button"
        aria-label="Notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E7F0F8] bg-white text-[#121212]"
      >
        <FiBell size={16} aria-hidden="true" />
      </button>

      {createPortal(
        <div
          aria-hidden={!open}
          className={`fixed inset-0 z-[1000] transition-[visibility] duration-300 ${
            open ? "visible" : "invisible"
          }`}
        >
          {/* The dimmed area: tapping it closes the screen */}
          <div
            onClick={close}
            className={`absolute inset-0 bg-black/30 transition-opacity duration-300 ${
              open ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* The screen itself, sliding in from the right */}
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="notifications-title"
            className={`absolute inset-y-0 right-0 flex w-full flex-col bg-white text-[#121212] shadow-[0_0_40px_5px_#EBF2F980] transition-transform duration-300 ease-out md:w-[420px] ${
              open ? "translate-x-0" : "translate-x-full"
            }`}
          >
            {/* Top row: the title and the close button */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#E7F0F8] bg-white px-4">
              <h2
                id="notifications-title"
                className="text-[16px] font-medium leading-6 text-[#171A1C]"
              >
                Notifications
              </h2>

              <button
                ref={closeRef}
                type="button"
                aria-label="Close notifications"
                onClick={close}
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[#E7F0F8] bg-white text-[#121212]"
              >
                <FiX size={16} aria-hidden="true" />
              </button>
            </div>

            {/* The list scrolls if there are many notifications */}
            <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
              {notifications.length > 0 ? (
                <ul className="flex flex-col gap-3 p-4">
                  {notifications.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-[#E7F0F8] bg-white p-4 shadow-[0_4px_4px_0_#040C4214]"
                    >
                      <p className="text-[14px] font-medium leading-5 text-[#121212]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[14px] font-normal leading-5.5 text-[#73818C]">
                        {item.message}
                      </p>
                      <p className="mt-2 text-[12px] font-normal leading-4 text-[#73818C]">
                        {item.time}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="p-6 text-center text-[14px] font-normal text-[#73818C]">
                  No notifications yet.
                </p>
              )}
            </div>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
};

export default NotificationBell;
