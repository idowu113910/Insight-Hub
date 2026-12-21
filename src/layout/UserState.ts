import { useSyncExternalStore } from "react";
import { clearRefreshState } from "./useRefreshState";

export type User = {
  name: string;
  email: string;
};

const KEY = "insightshub:user";

function load(): User | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

let current: User | null = load();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

// Call this after a successful sign up
export function saveUser(user: User) {
  current = user;
  try {
    localStorage.setItem(KEY, JSON.stringify(user));
  } catch {
    // storage unavailable: the name still shows until the page is refreshed
  }
  emit();
}

// Call this on log out
export function clearUser() {
  clearRefreshState();
  current = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  emit();
}

// Keeps other open tabs in step
window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    current = load();
    emit();
  }
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUser(): User | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

// "Maria Johnson" -> "MJ", "Maria" -> "M"
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}
