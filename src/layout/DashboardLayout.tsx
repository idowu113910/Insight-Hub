import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../parts/SideBar";

export default function DashboardLayout() {
  const { pathname } = useLocation();

  // Every page opens at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    // From 1024px up: sidebar on the left, the page on the right.
    // overflow-x-clip (not hidden) keeps the sidebar's sticky position working.
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F1F4F8] lg:flex">
      <Sidebar />

      <div className="min-w-0 flex-1">
        <Outlet /> {/* the current page renders here */}
      </div>
    </div>
  );
}
