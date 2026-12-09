import { useLocation } from "react-router-dom";
import { FiSidebar } from "react-icons/fi";
import { NAV_SUBTITLE, getActivePage } from "./pages";
import NotificationBell from "./NotificationBell";

// Top bar: full width, 56px tall, with a thin line under it.
// `data-open="top"` lets the page-open animation in MainHome drop it in from
// above, so keep it if you still want that effect.
//
// IMPORTANT: every page that has the footer (Dashboard, Data Management,
// Analytics, Performance, Settings, More) must render <NavBar /> itself. This
// bar reads the address bar to know which page is open, so a page with its own
// hard-coded header will keep showing its old title.
const NavBar = () => {
  const { pathname } = useLocation();

  // The page that is open (falls back to Dashboard)
  const current = getActivePage(pathname);

  return (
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
          {/* The name of the page that is open, on every screen size */}
          <h4 className="truncate text-[14px] font-medium leading-5 text-[#171A1C]">
            {current.title}
          </h4>

          <p className="truncate text-[12px] font-normal leading-4 text-[#73818C]">
            {current.subtitle ?? NAV_SUBTITLE}
          </p>
        </div>
      </div>

      {/* The bell and the notifications screen it opens */}
      <NotificationBell />
    </header>
  );
};

export default NavBar;
