import { useSyncExternalStore } from "react";

// One shared "is the data connected?" value for every page (Dashboard, Data
// Management, ...). It is saved in this browser so a refresh keeps it, and it
// is also kept in memory, so it still works between pages when the browser
// blocks storage (for example in a private window).
//
// TODO: once you have a backend, ask it whether the user is connected instead
// of using localStorage, and call it from the connect button on each page.

const STORAGE_KEY = "insightshub-connected";
const CHANGE_EVENT = "insightshub-connection-change";

let inMemory = false;

export const readConnected = (): boolean => {
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === "true") return true;
  } catch {
    // storage blocked: fall back to the in-memory value below
  }
  return inMemory;
};

export const saveConnected = () => {
  inMemory = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, "true");
  } catch {
    // storage blocked: the pages still agree until the tab is closed
  }
  // Tells every page that is open right now
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange); // connected on another page
  window.addEventListener("storage", onChange); // connected in another tab
  window.addEventListener("focus", onChange);
  window.addEventListener("pageshow", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
    window.removeEventListener("focus", onChange);
    window.removeEventListener("pageshow", onChange);
  };
};

// Live value for a page: it updates by itself when the connection changes
export const useConnected = () =>
  useSyncExternalStore(subscribe, readConnected, () => false);
