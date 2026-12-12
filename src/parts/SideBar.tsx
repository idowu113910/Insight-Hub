import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiBarChart2,
  FiDatabase,
  FiHome,
  FiLogOut,
  FiSettings,
} from "react-icons/fi";
import { GoChevronDown } from "react-icons/go";
import logo from "../assets/logo.svg";
import ThemeToggle from "../layout/ThemeToggle";
import { closeDrawer, useSidebar } from "../layout/sidebarState";
import { clearUser, getInitials, useUser } from "../layout/UserState";
import { logoutUser } from "./authApi";

// One list of page paths, kept the same as the footer's (src/parts/Footer.tsx)
// and the routes in App.tsx.
export const PATHS = {
  dashboard: "/dashboard",
  data: "/data",
  analytics: "/analytics",
  performance: "/performance",
  settings: "/settings",
};

// Where Log out sends you. Change this to your real login route.
const LOGIN_PATH = "/login";

// Settings opens the Settings page (the /settings route in App.tsx)
const navItems = [
  { label: "Dashboard", to: PATHS.dashboard, icon: FiHome },
  { label: "Data Management", to: PATHS.data, icon: FiDatabase },
  { label: "Analytics", to: PATHS.analytics, icon: FiBarChart2 },
  { label: "Performance", to: PATHS.performance, icon: FiActivity },
  { label: "Settings", to: PATHS.settings, icon: FiSettings },
];

// Tablet (768px to 1023px): hidden until the toggle icon is clicked, then it
// slides over the page with a dark backdrop.
// Desktop (1024px and up): beside the page, and the toggle icon hides or shows
// it. Phones never show it: they use the footer.
const Sidebar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { desktop, drawer } = useSidebar();

  // The name and email saved at sign up (DashboardLayout refreshes them from
  // the backend every time the dashboard opens)
  const user = useUser();
  const displayName = user?.name || "Guest";
  const displayEmail = user?.email || "";

  // The Log out row under the user card: opens when the card is tapped
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const userAreaRef = useRef<HTMLDivElement>(null);
  const userButtonRef = useRef<HTMLButtonElement>(null);

  // The tablet drawer and the user menu both close when you open a page
  useEffect(() => {
    closeDrawer();
    setUserMenuOpen(false);
  }, [pathname]);

  // ...and the drawer closes when you press Escape
  useEffect(() => {
    if (!drawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawer]);

  // The user menu closes when you tap outside it or press Escape
  useEffect(() => {
    if (!userMenuOpen) return;

    const onPointerDown = (e: PointerEvent) => {
      if (!userAreaRef.current?.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        userButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [userMenuOpen]);

  // The tablet drawer closing should also fold the user menu away
  useEffect(() => {
    if (!drawer && !desktop) setUserMenuOpen(false);
  }, [drawer, desktop]);

  // Signs out on the backend (clears the login cookie), then clears the saved
  // name and email on this device and goes to the login page
  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    await logoutUser();
    clearUser();

    setLoggingOut(false);
    setUserMenuOpen(false);
    closeDrawer();
    navigate(LOGIN_PATH, { replace: true });
  };

  return (
    <>
      {/* Tablet only: the dark area behind the drawer. Tapping it closes it. */}
      {drawer && (
        <div
          aria-hidden="true"
          onClick={closeDrawer}
          className="fixed inset-0 z-40 hidden bg-[#121212]/40 md:block lg:hidden"
        />
      )}

      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-50 hidden h-dvh w-60 shrink-0 flex-col bg-white shadow-[0_8px_24px_#040C4229] lg:sticky lg:top-0 lg:z-auto lg:shadow-none ${
          drawer ? "md:flex" : "md:hidden"
        } ${desktop ? "lg:flex" : "lg:hidden"}`}
      >
        <div className="px-3 pt-3">
          <Link to={PATHS.dashboard} className="flex h-6 items-center gap-1.25">
            <img src={logo} alt="" className="h-5 w-5" />
            <span className="text-[16px] font-semibold text-[#1890FF]">
              InsightsHub
            </span>
          </Link>

          <nav aria-label="Main" className="mt-4">
            <ul className="flex flex-col gap-4">
              {navItems.map((item) => (
                <li key={item.label}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `flex h-8 w-full items-center gap-2 rounded-lg px-3 text-left text-[14px] font-normal ${
                        isActive
                          ? "border border-[#0050B3] bg-[#1890FF] text-white"
                          : "text-[#52647A] hover:bg-[#F1F4F8]"
                      }`
                    }
                  >
                    <item.icon size={16} aria-hidden="true" />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* User card at the bottom. Tapping it opens the Log out row under it. */}
        <div ref={userAreaRef} className="mt-auto px-3 pb-5">
          <div className="border-t border-[#E7F0F8] px-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                ref={userButtonRef}
                type="button"
                aria-haspopup="true"
                aria-expanded={userMenuOpen}
                aria-controls="user-menu"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl bg-[#F8FAFC] p-2.5 text-left outline-none hover:bg-[#F1F4F8] focus-visible:ring-2 focus-visible:ring-[#1890FF]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#E6F4FF] text-[14px] font-medium text-[#1890FF]">
                  {getInitials(displayName)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium leading-5 text-[#121212]">
                    {displayName}
                  </span>
                  {displayEmail && (
                    <span className="block truncate text-[12px] font-normal leading-4 text-[#73818C]">
                      {displayEmail}
                    </span>
                  )}
                </span>
                <GoChevronDown
                  aria-hidden="true"
                  className={`size-3.5 shrink-0 text-[#121212] transition-transform duration-200 ${
                    userMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Light / dark mode. It is the same toggle as in the More card, so
                  both stay in step: the sun shows in light mode and the moon in
                  dark mode. The className keeps the round grey button look. */}
              <ThemeToggle className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F1F4F8] text-[#121212]" />
            </div>

            {/* Log out row: it slides open under the user card */}
            <div
              id="user-menu"
              className={`grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none ${
                userMenuOpen
                  ? "visible grid-rows-[1fr]"
                  : "invisible grid-rows-[0fr]"
              }`}
            >
              <div className="overflow-hidden">
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="mt-2 flex h-10 w-full cursor-pointer items-center gap-2 rounded-xl px-3 text-left text-[14px] font-normal text-[#E74C3C] outline-none hover:bg-[#FDECEC] focus-visible:ring-2 focus-visible:ring-[#E74C3C] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FiLogOut size={16} aria-hidden="true" />
                  {loggingOut ? "Logging out..." : "Log out"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
