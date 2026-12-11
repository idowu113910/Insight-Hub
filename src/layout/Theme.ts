import { useSyncExternalStore } from "react";

/* ========================================================================== */
/*                         LIGHT / DARK / SYSTEM THEME                        */
/* ========================================================================== */
//   "light"   always light (this is what a new visitor gets)
//   "dark"    always dark
//   "system"  follows the device (and changes by itself when the device does)
//
// The choice is kept in this browser. Dark mode works by adding the class
// "dark" to <html>; the colours below are swapped under that class, so none of
// the pages need to change.
//
// Dark mode only ever applies to the APP pages (the ones listed in APP_PATHS
// below, which are the pages wrapped by AppLayout in App.tsx). The website
// pages (Home, Features, Pricing, Contact) always stay light, whatever was
// chosen. The choice is still remembered: go back to an app page and it is
// dark again.
//
// Whether an app page is showing is worked out from the ADDRESS in the browser,
// every time the theme is applied and every time the address changes, so it
// does not depend on any other file switching something on.
//
// Import this file once at the top of main.tsx so the saved theme is applied
// the moment the app opens.

export type ThemePreference = "system" | "light" | "dark";

const THEME_KEY = "insightshub-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

// What a visitor gets when nothing has been chosen yet
const DEFAULT_PREFERENCE: ThemePreference = "light";

// What the browser's address bar / status bar is painted with
const THEME_COLOR = { light: "#F1F4F8", dark: "#0B0F14" };

// The dark page colour, and the dark card colour
const PAGE_DARK = "#0B0F14";
const CARD_DARK = "#151B23";

/* ------------------------- WHERE DARK MODE IS ALLOWED ---------------------- */
// The addresses of the app pages. Keep this list the same as the routes inside
// <AppLayout> in App.tsx, and the same as the list in index.html. If you add
// a new app page, add its path to both places.
export const APP_PATHS = [
  "/dashboard",
  "/data",
  "/analytics",
  "/more",
  "/performance",
  "/settings",
  "/notification",
  "/integration",
  "/error",
];

export const isAppPath = (pathname: string): boolean => {
  const path = pathname.replace(/\/+$/, "") || "/";
  return APP_PATHS.some((p) => path === p || path.startsWith(p + "/"));
};

// The page the browser is on right now (also works with "#/page" addresses)
const currentPath = (): string => {
  const { hash, pathname } = window.location;
  return hash.startsWith("#/") ? hash.slice(1) : pathname;
};

// True while an app page is showing
const inAppScope = (): boolean =>
  typeof window !== "undefined" && isAppPath(currentPath());

/* ----------------------------- THE DARK COLOURS ---------------------------- */
// Light colour used in InsightsHub -> its dark replacement. To adjust the dark
// look change the right-hand side of any line.

const BACKGROUNDS: Record<string, string> = {
  "#F1F4F8": "#222B36", // pills, hover rows (the page itself is handled below)
  "#F8FAFC": "#1B232D", // inputs, table headers, active menu item
  "#FFFFFF": CARD_DARK,
  "#E6F4FF": "#16304D", // initials circle in the sidebar
  "#F0F5FE": "#16304D", // initials circle in Settings
  "#E9F7EE": "#10241A", // "Processed" badge
  "#FCE4E2": "#3A1F1E", // round icon in the delete / deactivate pop-up
  "#121212": "#2A3441", // the black icon squares on the cards
};

const TEXTS: Record<string, string> = {
  "#121212": "#F3F4F6",
  "#171A1C": "#F3F4F6",
  "#52647A": "#B6BDC8",
  "#73818C": "#8B98A8",
  "#237A3B": "#4FC271", // greens, lighter so they read on dark
  "#1F6E3D": "#4FC271",
};

const BORDERS: Record<string, string> = {
  "#E7F0F8": "#2A3441",
  "#F0F5FF": "#2A3441",
  "#EEF2F7": "#232C37",
};

const PLACEHOLDERS: Record<string, string> = {
  "#73818C": "#6B7787",
  "#C6CCD3": "#5B6675",
};

/* ------------------------------ BUILDING THE CSS --------------------------- */

// Turns a class name like  bg-[#F8FAFC]  into  .bg-\[\#F8FAFC\]
const cls = (name: string) =>
  "." + name.replace(/[^a-zA-Z0-9_-]/g, (c) => "\\" + c);

// The ways a class can be written in the pages: plain, hover:, md:, xl: and so
// on. The screen-size ones only apply from their width up, exactly like in
// Tailwind, so they are wrapped in a media query.
const VARIANTS: { prefix: string; media: string; pseudo: string }[] = [
  { prefix: "", media: "", pseudo: "" },
  { prefix: "hover:", media: "", pseudo: ":hover" },
  { prefix: "focus:", media: "", pseudo: ":focus" },
  { prefix: "after:", media: "", pseudo: "::after" },
  { prefix: "md:", media: "(min-width:768px)", pseudo: "" },
  { prefix: "lg:", media: "(min-width:1024px)", pseudo: "" },
  { prefix: "xl:", media: "(min-width:1280px)", pseudo: "" },
];

type Item = { utility: string; css: string; not?: string };

const buildDarkCss = (): string => {
  const items: Item[] = [];

  for (const [light, dark] of Object.entries(BACKGROUNDS)) {
    items.push({
      utility: `bg-[${light}]`,
      css: `background-color:${dark}`,
    });
  }
  // White surfaces. Round white things (a switch knob, for example) stay white.
  items.push({
    utility: "bg-white",
    css: `background-color:${CARD_DARK}`,
    not: ':not([class*="rounded-full"])',
  });
  for (const [light, dark] of Object.entries(TEXTS)) {
    items.push({ utility: `text-[${light}]`, css: `color:${dark}` });
  }
  for (const [light, dark] of Object.entries(BORDERS)) {
    items.push({
      utility: `border-[${light}]`,
      css: `border-color:${dark}`,
    });
  }

  const out: string[] = [];
  const D = "html.dark ";

  // The page itself, and the text colour for anything without its own colour
  out.push(`${D}body{background-color:${PAGE_DARK};color:#F3F4F6}`);

  // Written variant by variant (all the plain classes first, then hover, then
  // the screen-size ones), so a screen-size class always beats a plain one,
  // like in Tailwind.
  for (const v of VARIANTS) {
    for (const item of items) {
      const rule = `${D}${cls(v.prefix + item.utility)}${item.not ?? ""}${v.pseudo}{${item.css}}`;
      out.push(v.media ? `@media ${v.media}{${rule}}` : rule);
    }
  }

  // "md:bg-transparent" must stay see-through on dark too
  for (const v of VARIANTS.filter((x) => x.media)) {
    out.push(
      `@media ${v.media}{${D}${cls(v.prefix + "bg-transparent")}{background-color:transparent}}`,
    );
  }

  // Placeholders in the search boxes and inputs
  for (const [light, dark] of Object.entries(PLACEHOLDERS)) {
    out.push(
      `${D}${cls(`placeholder:text-[${light}]`)}::placeholder{color:${dark}}`,
    );
  }

  // The full-height wrapper of every page (and the layout around them) uses the
  // page colour, not the pill colour. Written after the rules above so it wins.
  out.push(
    `${D}.min-h-dvh${cls("bg-[#F1F4F8]")},${D}.min-h-screen${cls("bg-[#F1F4F8]")}{background-color:${PAGE_DARK}}`,
  );

  // Pop-ups and menus lose their shadow on dark, so give them a thin edge
  out.push(
    `${D}[role="dialog"],${D}[role="alertdialog"],${D}[role="listbox"]{border:1px solid #2A3441}`,
  );

  // The pale glow around the footer bar and the More card would look like a
  // bright halo on dark, so on dark it becomes a soft dark shadow instead
  out.push(
    `${D}[class*="shadow-[0_0_40px_6px_#EBF2F9A6]"]{box-shadow:0 0 40px 6px rgba(0,0,0,0.55)}`,
    `${D}[class*="shadow-[0_0_40px_5px_#EBF2F980]"]{box-shadow:0 0 40px 5px rgba(0,0,0,0.55)}`,
  );

  // The More card sits inside a "dialog" box (see above), which would get an
  // edge around the whole area. The card has its own shape, so no edge here.
  out.push(`${D}#more-panel[role="dialog"]{border:0}`);

  // Drawn shapes: the chart lines and gradients, and the ring tracks
  out.push(
    `${D}[stroke="#121212"]{stroke:#F3F4F6}`,
    `${D}stop[stop-color="#121212"]{stop-color:#F3F4F6}`,
    `${D}[stroke="#F1F4F8"]{stroke:#2A3441}`,
    `${D}[stroke="#EEF2F7"]{stroke:#2A3441}`,
    // the thin vertical line that follows the pointer on the charts
    `${D}.bg-\\[\\#121212\\].w-px{background-color:#F3F4F6}`,
    // the grid lines behind the bars
    `${D}[class*="linear-gradient(to_right,#EEF2F7_1px"]{background-image:linear-gradient(to right,#232C37 1px,transparent 1px)}`,
    // the dark icon of the active item in the Settings menu turns light
    `${D}img[style*="invert(7%)"]{filter:brightness(0) invert(95%) !important}`,
  );

  return out.join("\n");
};

/* --------------------------------- THE LOGIC ------------------------------- */

const isPreference = (v: unknown): v is ThemePreference =>
  v === "system" || v === "light" || v === "dark";

export const getThemePreference = (): ThemePreference => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return isPreference(saved) ? saved : DEFAULT_PREFERENCE;
  } catch {
    return DEFAULT_PREFERENCE;
  }
};

const systemIsDark = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(DARK_QUERY).matches;

// Is the page dark right now (the choice, or the device when it is "System")
const resolveDark = (pref: ThemePreference): boolean =>
  pref === "dark" || (pref === "system" && systemIsDark());

// Puts the theme on the page. Dark is only ever applied on an app page: on the
// website pages the page is always light, whatever was chosen.
const applyTheme = (pref: ThemePreference) => {
  const dark = inAppScope() && resolveDark(pref);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";

  let meta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = dark ? THEME_COLOR.dark : THEME_COLOR.light;
};

// Everyone who is listening for a change (the Settings screen and the toggle
// buttons)
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export const setThemePreference = (pref: ThemePreference) => {
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    // storage blocked: the choice lasts until the page is closed
  }
  applyTheme(pref);
  notify();
};

// For the sun / moon buttons: switches to the opposite of what you see now
export const toggleTheme = () => {
  setThemePreference(
    document.documentElement.classList.contains("dark") ? "light" : "dark",
  );
};

// Kept so an AppLayout that still calls these keeps compiling. Whether an app
// page is showing is now worked out from the address, so they only make sure
// the page is up to date.
export const setThemeScope = (_active: boolean) => {
  applyTheme(getThemePreference());
  notify();
};

export const useThemeScope = (_active: boolean) => {
  // nothing to do: the address decides
};

/* --------------------------- FOLLOWING THE ADDRESS ------------------------- */
// The browser only tells us about the Back and Forward buttons by itself. When
// the app moves to another page (a link or navigate()), it uses pushState or
// replaceState, which say nothing. So those two are wrapped once: they do their
// normal job and then announce the change.

const ROUTE_EVENT = "insightshub-route-change";

const patchHistory = () => {
  const flag = "__insightshubHistoryPatched";
  const host = window as unknown as Record<string, unknown>;
  if (host[flag]) return;
  host[flag] = true;

  (["pushState", "replaceState"] as const).forEach((method) => {
    const original = window.history[method].bind(window.history);
    window.history[method] = (...args: Parameters<History["pushState"]>) => {
      original(...args);
      window.dispatchEvent(new Event(ROUTE_EVENT));
    };
  });
};

let started = false;

// Runs once: adds the dark colours, applies the saved choice, and keeps
// following the device while "System" is chosen, and the address
const initTheme = () => {
  if (started || typeof document === "undefined") return;
  started = true;

  const style = document.createElement("style");
  style.id = "insightshub-dark-theme";
  style.textContent = buildDarkCss();
  document.head.appendChild(style);

  applyTheme(getThemePreference());

  // The device switched between light and dark
  if (typeof window.matchMedia === "function") {
    const media = window.matchMedia(DARK_QUERY);
    const onSystemChange = () => {
      if (getThemePreference() === "system") {
        applyTheme("system");
        notify();
      }
    };
    if (media.addEventListener)
      media.addEventListener("change", onSystemChange);
    else media.addListener(onSystemChange); // older Safari
  }

  // The choice was changed in another tab
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_KEY || e.key === null) {
      applyTheme(getThemePreference());
      notify();
    }
  });

  // The page changed: an app page may have opened, or a website page
  const onRouteChange = () => {
    applyTheme(getThemePreference());
    notify();
  };
  patchHistory();
  window.addEventListener(ROUTE_EVENT, onRouteChange);
  window.addEventListener("popstate", onRouteChange);
  window.addEventListener("hashchange", onRouteChange);
};

initTheme();

// For React: the chosen option, updating whenever it changes
export const useThemePreference = (): ThemePreference =>
  useSyncExternalStore(
    (onChange: () => void) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    getThemePreference,
    () => DEFAULT_PREFERENCE,
  );

// For React: true while the page is dark (also when "System" is on a dark device)
export const useIsDark = (): boolean =>
  useSyncExternalStore(
    (onChange: () => void) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );

export const THEME_LABELS: Record<ThemePreference, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};
