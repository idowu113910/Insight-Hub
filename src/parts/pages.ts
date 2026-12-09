// One list for every page the footer opens. The footer (Footer) uses `label`
// and `path`, and the top bar (NavBar) uses `title` and `subtitle` for the page
// that was opened. Change the paths here and both follow.
export interface PageItem {
  path: string;
  label: string; // text under the icon in the footer
  title: string; // shown in the top bar
  subtitle?: string; // the line under the title (falls back to NAV_SUBTITLE)
}

export const pages: PageItem[] = [
  { path: "/dashboard", label: "Dashboard", title: "Dashboard" },
  { path: "/data", label: "Data Management", title: "Data Management" },
  { path: "/analytics", label: "Analytics", title: "Analytics" },
  {
    path: "/performance",
    label: "Performance",
    title: "Performance",
    subtitle: "Monitor performance metrics, trends, and insights in real time.",
  },
  {
    path: "/settings",
    label: "Settings",
    title: "Settings",
    subtitle: "Monitor performance metrics, trends, and insights in real time.",
  },
  { path: "/more", label: "More", title: "More" },
];

// The small line under the title, for pages that don't have their own
export const NAV_SUBTITLE = "Monitor your data and performance metrics";

// Which page the current address belongs to. Dashboard is the default.
export const getActivePage = (pathname: string): PageItem =>
  pages.find((page) => pathname.startsWith(page.path)) ?? pages[0];
