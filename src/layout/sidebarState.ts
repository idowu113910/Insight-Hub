import { useSyncExternalStore } from "react";

// Remembers whether the sidebar is showing, so the toggle button (in any page
// header) and the Sidebar itself always agree. No provider is needed: it is a
// tiny shared store, so you don't have to touch DashboardLayout.
//
//   desktop: the sidebar beside the page (1024px and up). Starts open.
//   drawer:  the sidebar sliding over the page (768px to 1023px). Starts closed.
type SidebarState = { desktop: boolean; drawer: boolean };

let state: SidebarState = { desktop: true, drawer: false };
const listeners = new Set<() => void>();

const set = (next: SidebarState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

// Phones (under 768px) don't use the sidebar: they use the footer instead
const isTabletUp = () => window.matchMedia("(min-width: 768px)").matches;
const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

// The toggle button: flips the sidebar for the screen size you are on
export const toggleSidebar = () => {
  if (!isTabletUp()) return;
  if (isDesktop()) set({ ...state, desktop: !state.desktop });
  else set({ ...state, drawer: !state.drawer });
};

// Closes the tablet drawer (backdrop tap, Escape, or after moving to a page)
export const closeDrawer = () => {
  if (state.drawer) set({ ...state, drawer: false });
};

export const useSidebar = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state,
  );
