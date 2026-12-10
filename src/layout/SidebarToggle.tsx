import { FiSidebar } from "react-icons/fi";
import { toggleSidebar } from "./sidebarState";

// The sidebar icon in the top bars. On tablet and desktop it shows or hides
// the sidebar. On phones it does nothing (phones use the footer instead).
const SidebarToggle = () => (
  <button
    type="button"
    aria-label="Toggle sidebar"
    onClick={toggleSidebar}
    className="flex shrink-0 cursor-pointer items-center justify-center text-[#121212]"
  >
    <FiSidebar size={18} aria-hidden="true" />
  </button>
);

export default SidebarToggle;
