import { useEffect, useState } from "react";

const PREFIX = "insightshub-view:";

// Like useState, but the value survives a browser refresh in the same tab
export function useRefreshState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = window.sessionStorage.getItem(PREFIX + key);
      return saved === null ? initial : (JSON.parse(saved) as T);
    } catch {
      return initial; // nothing usable saved, or storage is blocked
    }
  });

  useEffect(() => {
    try {
      window.sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // storage blocked: the page still works
    }
  }, [key, value]);

  return [value, setValue] as const;
}

// Forgets every remembered screen, so the next person starts fresh
export function clearRefreshState() {
  try {
    Object.keys(window.sessionStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // storage blocked: nothing was saved
  }
}
