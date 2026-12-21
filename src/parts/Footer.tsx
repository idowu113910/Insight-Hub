import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import dashbaord from "../assets/dashboard.svg";
import data from "../assets/data management.svg";
import analytict from "../assets/Analytict.svg";
import more from "../assets/More.svg";
import More from "../app/More";
import { useRefreshState } from "../layout/useRefreshState";

// The page each item goes to. Change a path here if your routes are different.
const DASHBOARD_PATH = "/dashboard";
const DATA_PATH = "/data";
const ANALYTICS_PATH = "/analytics";
const PERFORMANCE_PATH = "/performance";
const SETTINGS_PATH = "/settings";

// CSS filters that recolour an icon to the blue (#1890FF) or the gray (#73818C)
// used by the text, so the <img> icons themselves stay exactly as they are.
const BLUE_FILTER =
  "brightness(0) saturate(100%) invert(34%) sepia(36%) saturate(1872%) hue-rotate(182deg) brightness(130%) contrast(113%)";
const GRAY_FILTER =
  "brightness(0) saturate(100%) invert(87%) sepia(51%) saturate(40%) hue-rotate(157deg) brightness(52%) contrast(270%)";

const Footer = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // The page the More card was opened on. Because it is tied to the page, the
  // card closes by itself when the page changes (even with the back button).
  const [openPath, setOpenPath] = useRefreshState<string | null>(
    "footer-openPath",
    null,
  );
  const moreOpen = openPath === pathname;

  const closeMore = () => setOpenPath(null);

  // While the card is open: Escape closes it, and the page behind can't scroll
  useEffect(() => {
    if (!moreOpen) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPath(null);
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen, setOpenPath]);

  // Goes to a page, and closes the card first. The More card uses this for
  // Performance and Settings, so tapping Settings opens the Settings page.
  const go = (path: string) => {
    setOpenPath(null);
    navigate(path);
  };

  // The active item follows the page you are on, so it stays correct even when
  // each page renders its own copy of this footer. While the More card is open,
  // More is the active item. Performance and Settings belong to More too.
  const active = moreOpen
    ? "More"
    : pathname.startsWith(DATA_PATH)
      ? "Data Management"
      : pathname.startsWith(ANALYTICS_PATH)
        ? "Analytics"
        : pathname.startsWith(PERFORMANCE_PATH) ||
            pathname.startsWith(SETTINGS_PATH)
          ? "More"
          : "Dashboard";

  const color = (name: string) =>
    active === name ? "text-[#1890FF]" : "text-[#73818C]";

  const iconFilter = (name: string) => {
    const isActive = active === name;
    // The Dashboard icon is blue to begin with, the other icons are gray
    if (name === "Dashboard") return isActive ? "none" : GRAY_FILTER;
    return isActive ? BLUE_FILTER : "none";
  };

  return (
    <>
      {/* Dim layer behind the card. Tapping it closes the card. */}
      <div
        aria-hidden="true"
        onClick={closeMore}
        className={`fixed inset-0 z-40 bg-[#121212]/30 transition-opacity duration-300 motion-reduce:transition-none md:hidden ${
          moreOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* md:hidden = visible on phones only, hidden from 768px up.
          z-50 keeps the footer above the dim layer, so More can be tapped again.
          data-app-footer lets other pages (like the sign up verify screen)
          hide this footer. */}
      <div data-app-footer className="relative z-50 md:hidden">
        {/* The More card: it starts small at the More button and slides up and
            out to its full size. It slides back down when closed.
            inset-x-4 makes it as wide as the footer, minus 16px of space on
            the left and on the right, so it fills the screen on phones
            without touching the edges. */}
        <div
          id="more-panel"
          role="dialog"
          aria-label="More"
          aria-hidden={!moreOpen}
          className={`absolute inset-x-4 bottom-full mb-3 origin-bottom-right transition-[opacity,transform,visibility] duration-300 ease-out motion-reduce:transition-none ${
            moreOpen
              ? "visible translate-x-0 translate-y-0 scale-100 opacity-100"
              : "pointer-events-none invisible translate-x-3 translate-y-4 scale-90 opacity-0"
          }`}
        >
          <More onNavigate={go} />
        </div>

        {/* The footer bar. Its colours for dark mode come from Theme.ts (it
            swaps bg-white and this glow when the toggle is on dark), so do not
            add dark: classes here: those follow the device, not the toggle. */}
        <div className="flex py-3.5 px-6 justify-between shadow-[0_0_40px_6px_#EBF2F9A6] bg-white">
          <button
            type="button"
            onClick={() => go(DASHBOARD_PATH)}
            aria-current={active === "Dashboard" ? "page" : undefined}
            className={`flex flex-col ${color("Dashboard")} gap-3 items-center text-center cursor-pointer`}
          >
            <img
              src={dashbaord}
              alt=""
              className="w-3 h-[11.01px]"
              style={{ filter: iconFilter("Dashboard") }}
            />

            <p className="font-normal text-[12px]">Dashboard</p>
          </button>
          <button
            type="button"
            onClick={() => go(DATA_PATH)}
            aria-current={active === "Data Management" ? "page" : undefined}
            className={`flex flex-col ${color("Data Management")} gap-3 items-center text-center cursor-pointer`}
          >
            <img
              src={data}
              alt=""
              className="w-3 h-[11.01px]"
              style={{ filter: iconFilter("Data Management") }}
            />

            <p className="font-normal text-[12px]">Data Management</p>
          </button>
          <button
            type="button"
            onClick={() => go(ANALYTICS_PATH)}
            aria-current={active === "Analytics" ? "page" : undefined}
            className={`flex flex-col ${color("Analytics")} gap-3 items-center text-center cursor-pointer`}
          >
            <img
              src={analytict}
              alt=""
              className="w-3 h-[11.01px]"
              style={{ filter: iconFilter("Analytics") }}
            />

            <p className="font-normal text-[12px]">Analytics</p>
          </button>

          {/* Opens and closes the More card instead of going to another page */}
          <button
            type="button"
            onClick={() => setOpenPath(moreOpen ? null : pathname)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            aria-controls="more-panel"
            className={`flex flex-col ${color("More")} gap-3 items-center text-center cursor-pointer`}
          >
            <img
              src={more}
              alt=""
              className="w-3 h-[11.01px]"
              style={{ filter: iconFilter("More") }}
            />

            <p className="font-normal text-[12px]">More</p>
          </button>
        </div>
      </div>
    </>
  );
};

export default Footer;
