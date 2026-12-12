import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../parts/SideBar";
import { getMe } from "../parts/authApi";
import { saveUser } from "./UserState";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // False until the backend has said whether someone is signed in. Nothing
  // from the dashboard shows before that, so a signed out visitor never sees
  // it flash on screen.
  const [checked, setChecked] = useState(false);

  // Every page opens at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Asks the backend who is signed in (once, when the dashboard opens or is
  // refreshed). No valid login: back to the login page. Signed in: save the
  // name and email from the database, so the Sidebar and the More page always
  // show the name used when the account was created.
  useEffect(() => {
    let active = true;

    getMe().then((user) => {
      if (!active) return;

      if (!user) {
        navigate("/login", { replace: true });
        return;
      }

      saveUser({
        name: `${user.firstName} ${user.lastName}`.trim(),
        email: user.email,
      });
      setChecked(true);
    });

    return () => {
      active = false;
    };
  }, [navigate]);

  if (!checked) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-dvh w-full items-center justify-center bg-[#F1F4F8]"
      >
        <span
          aria-hidden="true"
          className="size-10 animate-spin rounded-full border-4 border-[#1890FF]/20 border-t-[#1890FF] motion-reduce:animate-[spin_2s_linear_infinite]"
        />
        <span className="sr-only">Loading your dashboard</span>
      </div>
    );
  }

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
