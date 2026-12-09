import { Link, NavLink } from "react-router-dom";
import {
  FiActivity,
  FiBarChart2,
  FiDatabase,
  FiHome,
  FiSettings,
} from "react-icons/fi";
import { GoChevronDown } from "react-icons/go";
import logo from "../assets/logo.svg";
import ThemeToggle from "../layout/ThemeToggle";

// One list of page paths, kept the same as the footer's (src/parts/Footer.tsx)
// and the routes in App.tsx.
export const PATHS = {
  dashboard: "/dashboard",
  data: "/data",
  analytics: "/analytics",
  performance: "/performance",
  settings: "/settings",
};

// Settings opens the Settings page (the /settings route in App.tsx)
const navItems = [
  { label: "Dashboard", to: PATHS.dashboard, icon: FiHome },
  { label: "Data Management", to: PATHS.data, icon: FiDatabase },
  { label: "Analytics", to: PATHS.analytics, icon: FiBarChart2 },
  { label: "Performance", to: PATHS.performance, icon: FiActivity },
  { label: "Settings", to: PATHS.settings, icon: FiSettings },
];

// Placeholder user: replace with the signed-in user
const currentUser = {
  name: "Maria Johnson",
  email: "mariajohnson@gmail.com",
  initials: "MJ",
};

// Shown from 1024px up. Phones and small tablets use the top bar and footer.
const Sidebar = () => {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-white lg:flex">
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

      {/* User card at the bottom */}
      <div className="mt-auto px-3 pb-5">
        <div className="flex items-center gap-2 border-t border-[#E7F0F8] px-2 pt-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-[#F8FAFC] p-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#E6F4FF] text-[14px] font-medium text-[#1890FF]">
              {currentUser.initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium leading-5 text-[#121212]">
                {currentUser.name}
              </p>
              <p className="truncate text-[12px] font-normal leading-4 text-[#73818C]">
                {currentUser.email}
              </p>
            </div>
            <GoChevronDown
              aria-hidden="true"
              className="size-3.5 shrink-0 text-[#121212]"
            />
          </div>

          {/* Light / dark mode. It is the same toggle as in the More card, so
              both stay in step: the sun shows in light mode and the moon in
              dark mode. The className keeps the round grey button look. */}
          <ThemeToggle className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F1F4F8] text-[#121212]" />
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
