import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { CiSettings } from "react-icons/ci";
import { FiLogOut } from "react-icons/fi";
import { RiArrowDownSLine } from "react-icons/ri";
import speed from "../assets/dashboard-speed-01.svg";
import ThemeToggle from "../layout/ThemeToggle";
import { clearUser, getInitials, useUser } from "../layout/UserState";
import { logoutUser } from "../parts/authApi";

type MoreProps = {
  // Called with a page path when Performance or Settings is tapped
  onNavigate?: (path: string) => void;
};

// Where Log out sends you. Change this to your real login route.
const LOGIN_PATH = "/login";

// The card that slides up from the footer's More button
const More = ({ onNavigate }: MoreProps) => {
  const { pathname } = useLocation();

  // The name and email saved at sign up (DashboardLayout refreshes them from
  // the backend every time the dashboard opens)
  const user = useUser();
  const displayName = user?.name || "Guest";
  const displayEmail = user?.email || "";

  // The Log out row under the user row: opens when the name is tapped
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const userAreaRef = useRef<HTMLDivElement>(null);
  const userButtonRef = useRef<HTMLButtonElement>(null);

  // The Log out row folds away when the page changes
  useEffect(() => {
    setUserMenuOpen(false);
  }, [pathname]);

  // It also closes when you tap outside it (this includes the dim layer and
  // the footer buttons, so it is folded away when the card closes) or press
  // Escape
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

  // Signs out on the backend (clears the login cookie), then clears the saved
  // name and email on this device and goes to the login page
  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    await logoutUser();
    clearUser();

    setLoggingOut(false);
    setUserMenuOpen(false);
    onNavigate?.(LOGIN_PATH);
  };

  return (
    <div
      className="flex min-h-61.5 w-full flex-col gap-5 rounded-[20px] bg-white px-8
     py-6 shadow-[0_0_40px_5px_#EBF2F980]"
    >
      <button
        type="button"
        onClick={() => onNavigate?.("/performance")}
        className="flex cursor-pointer items-center gap-2.5 text-left"
      >
        <img src={speed} alt="" className="text-[#73818C]" />

        <span className="text-[14px] font-normal text-[#73818C]">
          Performance
        </span>
      </button>

      {/* Opens the Settings page */}
      <button
        type="button"
        onClick={() => onNavigate?.("/settings")}
        className="flex cursor-pointer items-center gap-2.5 text-left"
      >
        <CiSettings aria-hidden="true" className="text-[#73818C]" />

        <span className="text-[14px] font-normal text-[#73818C]">Settings</span>
      </button>

      <div className="w-full border border-[#E7F0F8]"></div>

      {/* User row: tapping the name opens the Log out row under it. The email
          shortens with "..." instead of pushing the icons out. */}
      <div ref={userAreaRef} className="mt-4 w-full">
        <div className="flex w-full items-center gap-4">
          <button
            ref={userButtonRef}
            type="button"
            aria-haspopup="true"
            aria-expanded={userMenuOpen}
            aria-controls="more-user-menu"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#1890FF]"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#E6F4FF] text-[14px] font-medium text-[#1890FF]">
              {getInitials(displayName)}
            </span>

            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[14px] font-normal text-[#121212]">
                {displayName}
              </span>

              {displayEmail && (
                <span className="truncate text-[12px] font-normal text-[#73818C]">
                  {displayEmail}
                </span>
              )}
            </span>

            <RiArrowDownSLine
              aria-hidden="true"
              className={`shrink-0 text-[#121212] transition-transform duration-200 ${
                userMenuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <div className="flex shrink-0 items-center gap-4">
            {/* Light / dark mode: the same toggle as in the sidebar */}
            <ThemeToggle />
          </div>
        </div>

        {/* Log out row: it slides open under the user row */}
        <div
          id="more-user-menu"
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
              className="mt-3 flex h-10 w-full cursor-pointer items-center gap-2 rounded-xl px-3 text-left text-[14px] font-normal text-[#E74C3C] outline-none hover:bg-[#FDECEC] focus-visible:ring-2 focus-visible:ring-[#E74C3C] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiLogOut size={16} aria-hidden="true" />
              {loggingOut ? "Logging out..." : "Log out"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default More;
