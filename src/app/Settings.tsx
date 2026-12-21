import { useEffect, useRef, useState } from "react";
import type {
  ChangeEvent,
  ClipboardEvent,
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import type { IconType } from "react-icons";
import NavBar from "../parts/NavBar";
import acc from "../assets/ACCOUNT.svg";
import { TbBell } from "react-icons/tb";
import {
  FiAlertTriangle,
  FiCheck,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { GoCheck, GoDownload } from "react-icons/go";
import integrations from "../assets/integrations.svg";
import data from "../assets/Data privacy.svg";
import preferences from "../assets/Preferences 2.svg";
import cancel from "../assets/cancel.svg";
import drop from "../assets/dropdown.svg";
import google from "../assets/google analytics.svg";
import slack from "../assets/Slack.svg";
import mail from "../assets/Gmail.svg";
import shopify from "../assets/shopify.svg";
import { IoArrowForwardOutline } from "react-icons/io5";
import { RiEyeCloseLine, RiEyeLine } from "react-icons/ri";
import {
  THEME_LABELS,
  setThemePreference,
  useThemePreference,
} from "../layout/Theme";
import { useUser } from "../layout/UserState";
import { useRefreshState } from "../layout/useRefreshState";

/* ------------------------------ The profile ------------------------------ */

type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  photo: string; // the picture as text (a data URL). Empty means no picture.
};

// What shows before anything has been changed. The name and email always come
// from the account (see useUser in the component below).
const defaultProfile: Profile = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "", // empty shows "---" on the page
  photo: "",
};

/* ------------------------------- Last login ------------------------------- */
// The time the person logged in (or set up the account), saved in this browser
// as an exact moment (an ISO timestamp), and shown in THEIR own timezone.
//
// Your sign-in / sign-up flow should save it the moment a login succeeds (for
// example just before it sends the person to the dashboard):
//
//   localStorage.setItem("insightshub-last-login", new Date().toISOString());
//
// Once you have a backend, send back the real login time from there and pass it
// in here instead.
const LOGIN_KEY = "insightshub-last-login";

// Reads the saved login time. If nothing was saved yet (the login flow does not
// save it yet), this visit is used as the starting point and saved, so the time
// shown is a real moment and never a made-up one.
const loadLastLogin = (): Date => {
  try {
    const raw = window.localStorage.getItem(LOGIN_KEY);
    if (raw) {
      const saved = new Date(raw);
      if (!Number.isNaN(saved.getTime())) return saved;
    }

    const now = new Date();
    window.localStorage.setItem(LOGIN_KEY, now.toISOString());
    return now;
  } catch {
    return new Date(); // storage is blocked: use the moment the page opened
  }
};

// 2026-12-08T14:32 -> "8 Dec 2026, 14:32" (24-hour clock, the person's timezone)
const formatLogin = (date: Date): string => {
  const day = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return `${day}, ${time}`;
};

// The profile is saved in this browser, so a refresh keeps it. Once you have a
// backend, load it from there instead and keep these as a fallback.
const STORAGE_KEY = "insightshub-profile";

const loadProfile = (): Profile => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProfile;

    const saved = JSON.parse(raw);
    const text = (value: unknown, fallback: string) =>
      typeof value === "string" ? value : fallback;

    return {
      firstName: text(saved.firstName, defaultProfile.firstName),
      lastName: text(saved.lastName, defaultProfile.lastName),
      email: text(saved.email, defaultProfile.email),
      phone: text(saved.phone, defaultProfile.phone),
      photo:
        typeof saved.photo === "string" && saved.photo.startsWith("data:image/")
          ? saved.photo
          : "",
    };
  } catch {
    return defaultProfile; // nothing saved, broken data, or storage is blocked
  }
};

// Returns false when the browser would not keep it (storage full or blocked)
const saveProfileToStorage = (profile: Profile): boolean => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
};

/* ----------------------------- Notifications ----------------------------- */
// The three groups on the Notifications screen. Each item is a tick box:
// an empty blue box when it is off, and a tick when it is on.
const notificationGroups: {
  id: string;
  title: string;
  items: { id: string; label: string }[];
}[] = [
  {
    id: "email",
    title: "Email Alerts",
    items: [
      { id: "system", label: "System alerts" },
      { id: "errorSpikes", label: "Error spikes" },
      { id: "weekly", label: "Weekly report" },
      { id: "accountUpdates", label: "Account updates" },
    ],
  },
  {
    id: "push",
    title: "Push notification",
    items: [
      { id: "errors", label: "Errors" },
      { id: "successes", label: "Successes" },
    ],
  },
  {
    id: "inApp",
    title: "In-App Alerts",
    items: [
      { id: "badge", label: "Badge count" },
      { id: "sound", label: "Sound on alert" },
      { id: "buggle", label: "Buggle.count" },
    ],
  },
];

// What is ticked the first time (like your design: only "Sound on alert")
const defaultNotifications: Record<string, boolean> = { sound: true };

// What is ticked is saved in this browser, so a refresh keeps it. Once you have
// a backend, load and save it there instead.
const NOTIFICATIONS_KEY = "insightshub-notifications";

const loadNotifications = (): Record<string, boolean> => {
  try {
    const raw = window.localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) return defaultNotifications;

    const saved = JSON.parse(raw);
    const result: Record<string, boolean> = {};
    notificationGroups.forEach((group) =>
      group.items.forEach((item) => {
        result[item.id] =
          typeof saved?.[item.id] === "boolean"
            ? saved[item.id]
            : (defaultNotifications[item.id] ?? false);
      }),
    );
    return result;
  } catch {
    return defaultNotifications; // nothing saved, broken data, or storage is blocked
  }
};

const saveNotifications = (value: Record<string, boolean>) => {
  try {
    window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(value));
  } catch {
    // storage blocked: the boxes still work, they just won't be remembered
  }
};

/* ---------------------- Preferences and Data & Privacy --------------------- */
// The lists behind the dropdowns. `value` is what is saved, `label` is what is
// shown. The first choice in each list is not special: the starting choice is
// set in `defaultPreferences` below.
type Option = { value: string; label: string };

const languageOptions: Option[] = [
  { value: "en", label: "English" },
  { value: "fr", label: "French" },
  { value: "es", label: "Spanish" },
  { value: "pt", label: "Portuguese" },
];

const timeZoneOptions: Option[] = [
  { value: "utc-8", label: "( UTC- 08:00 ) Pacific Time" },
  { value: "utc-4", label: "( UTC- 04:00 ) Eastern Time" },
  { value: "utc+0", label: "( UTC+ 00:00 ) Greenwich Mean Time" },
  { value: "utc+1", label: "( UTC+ 01:00 ) West Africa Time" },
  { value: "utc+3", label: "( UTC+ 03:00 ) East Africa Time" },
  { value: "utc+5.5", label: "( UTC+ 05:30 ) India Standard Time" },
];

const refreshOptions: Option[] = [
  { value: "30s", label: "Every 30 sec" },
  { value: "1m", label: "Every 1 min" },
  { value: "5m", label: "Every 5 min" },
  { value: "15m", label: "Every 15 min" },
  { value: "30m", label: "Every 30 min" },
];

const retentionOptions: Option[] = [
  { value: "30d", label: "30 Days" },
  { value: "90d", label: "90 Days" },
  { value: "6m", label: "6 Months" },
  { value: "1y", label: "1 Year" },
  { value: "2y", label: "2 Years" },
];

type Preferences = {
  language: string;
  timeZone: string;
  refresh: string;
  retention: string;
};

// What shows the first time (like your designs)
const defaultPreferences: Preferences = {
  language: "en",
  timeZone: "utc-4",
  refresh: "1m",
  retention: "1y",
};

// The choices are saved in this browser, so a refresh keeps them. Once you have
// a backend, load and save them there instead.
const PREFERENCES_KEY = "insightshub-preferences";

const loadPreferences = (): Preferences => {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return defaultPreferences;

    const saved = JSON.parse(raw);
    // A saved choice is only used when it is still one of the options
    const pick = (value: unknown, options: Option[], fallback: string) =>
      typeof value === "string" && options.some((o) => o.value === value)
        ? value
        : fallback;

    return {
      language: pick(
        saved?.language,
        languageOptions,
        defaultPreferences.language,
      ),
      timeZone: pick(
        saved?.timeZone,
        timeZoneOptions,
        defaultPreferences.timeZone,
      ),
      refresh: pick(saved?.refresh, refreshOptions, defaultPreferences.refresh),
      retention: pick(
        saved?.retention,
        retentionOptions,
        defaultPreferences.retention,
      ),
    };
  } catch {
    return defaultPreferences; // nothing saved, broken data, or storage is blocked
  }
};

const savePreferences = (value: Preferences) => {
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(value));
  } catch {
    // storage blocked: the choices still work, they just won't be remembered
  }
};

// Starts a download of everything this app has saved in the browser for the
// account (profile, choices and so on), as one file.
// TODO: once you have a backend, download the real export from there instead.
const downloadMyData = () => {
  const everything: Record<string, unknown> = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (!key || !key.startsWith("insightshub")) continue;

    const value = window.localStorage.getItem(key);
    try {
      everything[key] = value === null ? null : JSON.parse(value);
    } catch {
      everything[key] = value; // plain text, not JSON
    }
  }

  const file = new Blob([JSON.stringify(everything, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "insightshub-data.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

// The gray name on the left of a row in Preferences and Data & Privacy
const rowLabelClass = "text-[14px] font-normal leading-[22px] text-[#73818C]";

// A dropdown: the chosen option with a small arrow, and a list that opens under
// it. `boxed` gives it the bordered box that Data & Privacy has on tablet and
// desktop (on phones it is plain text with the arrow).
const PrefSelect = ({
  label,
  value,
  options,
  onChange,
  boxed = false,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  boxed?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value) ?? options[0];

  // Tapping outside the list, or pressing Escape, closes it
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative w-fit">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex cursor-pointer items-center gap-1.75 text-left text-[14px] font-medium leading-[22px] text-[#121212] ${
          boxed
            ? "md:h-9 md:gap-2 md:rounded-lg md:border md:border-[#E7F0F8] md:bg-white md:px-3"
            : ""
        }`}
      >
        <span>{selected.label}</span>
        <img
          src={drop}
          alt=""
          className={`shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* The list slides down and fades in. On tablet and desktop the value
          sits at the right edge, so the list lines up with its right side. */}
      <ul
        role="listbox"
        aria-label={label}
        className={`absolute top-full left-0 z-20 mt-2 max-w-[calc(100vw-3rem)] min-w-44 origin-top rounded-xl border border-[#E7F0F8] bg-white p-1.5 shadow-[0_8px_24px_#040C4214] transition-[opacity,transform,visibility] duration-200 ease-out md:right-0 md:left-auto ${
          open
            ? "visible translate-y-0 opacity-100"
            : "pointer-events-none invisible -translate-y-2 opacity-0"
        }`}
      >
        {options.map((option) => {
          const isSelected = option.value === selected.value;

          return (
            <li
              key={option.value}
              role="option"
              aria-selected={isSelected}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-[14px] font-normal hover:bg-[#F1F4F8] md:whitespace-nowrap ${
                isSelected ? "text-[#1890FF]" : "text-[#121212]"
              }`}
            >
              {option.label}
              {isSelected && (
                <GoCheck aria-hidden="true" className="size-4 shrink-0" />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/* ------------------------------ Integrations ------------------------------ */
// The four tools on the Integrations screen. `connected` decides the green
// border and the "Connected" badge. These are sample values: the real ones come
// from your backend.
type IntegrationApp = {
  id: string;
  name: string;
  description: string;
  logo: string;
  connected: boolean;
};

const integrationApps: IntegrationApp[] = [
  {
    id: "google-analytics",
    name: "Google Analytics",
    description: "Sync your website analytics data",
    logo: google,
    connected: true,
  },
  {
    id: "slack",
    name: "Slack",
    description: "Receive notifications in your slack workspace",
    logo: slack,
    connected: false,
  },
  {
    id: "mailchimp",
    name: "MailChimp",
    description: "Sync customer data with email campaigns",
    logo: mail,
    connected: false,
  },
  {
    id: "shopify",
    name: "Shopify",
    description: "Import your e-commerce store data",
    logo: shopify,
    connected: false,
  },
];

/* ----------------------- Deactivate and delete account ---------------------- */
// Where the person goes after the account is deleted or deactivated. Change
// these to your sign-up and sign-in pages if they are not "/".
const AFTER_DELETE_PATH = "/";
const AFTER_DEACTIVATE_PATH = "/";

// How long the success message shows before the person is sent away (ms)
const REDIRECT_MS = 1600;

// Set when the account is deactivated. Your sign-in flow should remove it
// when the person signs in again, which reactivates the account:
//
//   localStorage.removeItem("insightshub-deactivated");
const DEACTIVATED_KEY = "insightshub-deactivated";

// Keys in the browser that keep the person signed in, besides the ones that
// start with "insightshub". Add the names your login uses (for example a
// token), so both actions sign the person out completely.
const AUTH_KEYS: string[] = [];

// Signs the person out in this browser
const signOutInBrowser = () => {
  AUTH_KEYS.forEach((key) => window.localStorage.removeItem(key));
  window.sessionStorage.clear();
};

// Deactivate: hides the account and signs the person out. The profile stays
// saved, so signing in again brings everything back.
// TODO: tell your backend to deactivate the account before running this.
const deactivateInBrowser = () => {
  window.localStorage.setItem(DEACTIVATED_KEY, new Date().toISOString());
  signOutInBrowser();
};

// Delete: removes everything this app saved in the browser for the account
// (the profile, picture, login time and so on) and signs the person out.
// TODO: tell your backend to delete the account and its data before running this.
const deleteInBrowser = () => {
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key) keys.push(key);
  }
  keys
    .filter((key) => key.startsWith("insightshub"))
    .forEach((key) => window.localStorage.removeItem(key));

  signOutInBrowser();
};

// What each pop-up says. The red button runs the action.
const confirmCopy: Record<
  "delete" | "deactivate",
  {
    title: string;
    text: string;
    action: string;
    working: string;
    icon: IconType;
  }
> = {
  delete: {
    title: "Delete your account?",
    text: "This will permanently delete all your records and related data. Once deleted, this action cannot be undone.",
    action: "Delete",
    working: "Deleting...",
    icon: FiTrash2,
  },
  deactivate: {
    title: "Deactivate your account?",
    text: "Your profile and activity will be hidden. You can sign in anytime to reactivate.",
    action: "Deactivate",
    working: "Deactivating...",
    icon: FiAlertTriangle,
  },
};

/* ------------------------------ The picture ------------------------------ */

// The biggest file that can be chosen, and the size it is shrunk to. A small
// square picture keeps what is saved in the browser tiny.
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const PHOTO_SIZE = 256;

// Reads a picture chosen on the device, crops it to a square from the middle,
// shrinks it and gives it back as text that can be saved. Rejects with a
// message the person can read.
const readPhoto = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please choose a picture (JPG, PNG or similar)."));
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      reject(new Error("That picture is too large. Choose one under 10 MB."));
      return;
    }

    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);

      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const sx = (image.naturalWidth - side) / 2;
      const sy = (image.naturalHeight - side) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = PHOTO_SIZE;
      canvas.height = PHOTO_SIZE;
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("We couldn't read that picture. Try another one."));
        return;
      }

      // A white background, so transparent pictures don't turn black
      context.fillStyle = "#FFFFFF";
      context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
      context.drawImage(
        image,
        sx,
        sy,
        side,
        side,
        0,
        0,
        PHOTO_SIZE,
        PHOTO_SIZE,
      );

      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("We couldn't read that picture. Try a JPG or PNG."));
    };

    image.src = url;
  });

// "Maria" + "Johnson" -> "MJ"
const getInitials = (firstName: string, lastName: string) =>
  `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.toUpperCase() ||
  "?";

// The round picture: the chosen photo, or the initials when there is none
const Avatar = ({ photo, initials }: { photo: string; initials: string }) => (
  <span className="flex size-15 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F0F5FE] text-[20px] font-medium text-[#121212]">
    {photo ? (
      <img
        src={photo}
        alt="Profile picture"
        className="size-full object-cover"
      />
    ) : (
      initials
    )}
  </span>
);

/* -------------------------------- The menu -------------------------------- */

// The picture icons are image files with a fixed colour, so the text colour
// can't change them. When an item is active this filter turns its icon into
// the same dark colour (#121212) as its text. Inactive icons keep their
// original gray.
const ACTIVE_ICON_FILTER = "brightness(0) invert(7%)";

// Draws a picture icon for the menu, dark when its item is active
const menuImage = (src: string, active: boolean) => (
  <img
    src={src}
    alt=""
    className="shrink-0 transition-[filter] duration-200"
    style={{ filter: active ? ACTIVE_ICON_FILTER : "none" }}
  />
);

// The menu on the left. `icon` draws what shows before the name, and gets
// told whether the item is the active one. `title` is the heading shown in the
// content (the label is used when there is none), and `backLabel` is the text
// of the back button on phones (it says "Settings" when there is none). A tab
// with a `backLabel` also gets the title row at the top on tablet and desktop.
const tabs: {
  id: string;
  label: string;
  title?: string;
  backLabel?: string;
  description: string;
  icon: (active: boolean) => ReactNode;
}[] = [
  {
    id: "account",
    label: "My Account",
    description: "Manage your login details, security and more.",
    icon: (active) => menuImage(acc, active),
  },
  {
    id: "notifications",
    label: "Notifications",
    title: "Notification",
    backLabel: "Notification Details",
    description: "Manage your login details, security and more.",
    icon: (active) => (
      <TbBell
        size={14}
        aria-hidden="true"
        className={`shrink-0 transition-colors duration-200 ${
          active ? "text-[#121212]" : "text-[#73818C]"
        }`}
      />
    ),
  },
  {
    id: "preferences",
    label: "Preferences",
    title: "App Preference",
    backLabel: "App Preferences Details",
    description: "Manage your login details, security and more.",
    icon: (active) => menuImage(preferences, active),
  },
  {
    id: "privacy",
    label: "Data & Privacy",
    title: "Data & Privacy",
    backLabel: "Data & Privacy Details",
    description: "Determine how long you will like to retain your data.",
    icon: (active) => menuImage(data, active),
  },
  {
    id: "integrations",
    label: "Integrations",
    title: "Integrations",
    backLabel: "Integrations Details",
    description: "Connect your tools and streamline your workflow.",
    icon: (active) => menuImage(integrations, active),
  },
];

// A name on the left with its value on the right
const InfoRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex items-center justify-between gap-4 text-[14px] leading-5 font-normal">
    <p className="text-[#73818C]">{label}</p>
    {children}
  </div>
);

// Shared look of the text boxes in the edit screen
const labelClass = "text-[14px] font-medium leading-5 text-[#121212]";
const fieldClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#E7F0F8] bg-[#F8FAFC] px-4 text-[16px] pointer-fine:text-[14px] font-medium text-[#121212] outline-none placeholder:text-[#C6CCD3] focus:border-[#1890FF]";

// Everything the Tab key can land on inside a pop-up
const FOCUSABLE =
  "button:not([disabled]), input:not([type='file']), [tabindex]:not([tabindex='-1'])";

// Escape closes a pop-up, and the Tab key stays inside it while it is open
const handlePopupKeys = (
  e: ReactKeyboardEvent<HTMLDivElement>,
  popup: HTMLDivElement | null,
  close: () => void,
) => {
  if (e.key === "Escape") {
    e.preventDefault();
    close();
    return;
  }

  if (e.key === "Tab") {
    if (!popup) return;
    const items = Array.from(
      popup.querySelectorAll<HTMLElement>(FOCUSABLE),
    ).filter((item) => item.offsetParent !== null);
    if (items.length === 0) return;

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;

    if (e.shiftKey && (active === first || active === popup)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }
};

// How long a pop-up takes to fade out before it is removed (milliseconds)
const CLOSE_MS = 200;

// How long the success message stays, and how long it takes to fade out (milliseconds)
const TOAST_MS = 4000;
const TOAST_FADE_MS = 300;

// What the message says after the profile is saved
const PROFILE_TOAST = {
  title: "Profile Updated Successfully",
  text: "Your profile has been updated successfully",
};

// What the message says after the password is changed
const PASSWORD_TOAST = {
  title: "Password Changed",
  text: "Your password has been changed successfully.",
};

/* -------------------------- The verification code -------------------------- */
// After Change Password is clicked, a code is sent to the account's email and
// this many digits are asked for. Change the number here and the boxes follow
// (the screen design shows 5).
const CODE_LENGTH = 5;

// Seconds before "Request a new code" can be used again
const RESEND_SECONDS = 30;

// The top bar (NavBar) is on top of the page. The footer comes from AppLayout.
const Settings = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useRefreshState(
    "settings-activeTab",
    "account",
  );
  // Phones show one screen at a time: the menu, or the page you tapped.
  // From 768px up both are always on screen, so this only matters on phones.
  const [screen, setScreen] = useRefreshState<"menu" | "detail">(
    "settings-screen",
    "menu",
  );
  const current = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];

  // Notifications, Preferences, Data & Privacy and Integrations start with a
  // title row (the back button) at the top on tablet and desktop
  const hasHeader = Boolean(current.backLabel);
  const isNotify = activeTab === "notifications";
  const isIntegrations = activeTab === "integrations";
  // Preferences and Data & Privacy are lists of rows (a name on the left, its
  // value on the right) with the taller card of your tablet design
  const isList = activeTab === "preferences" || activeTab === "privacy";

  // ---- Notifications: which boxes are ticked (kept in this browser) ----
  const [notify, setNotify] =
    useState<Record<string, boolean>>(loadNotifications);

  const toggleNotify = (id: string) => {
    const next = { ...notify, [id]: !notify[id] };
    setNotify(next);
    // TODO: send the new choice to your backend as well
    saveNotifications(next);
  };

  // ---- Preferences and Data & Privacy: the dropdown choices ----
  const [prefs, setPrefs] = useState<Preferences>(loadPreferences);
  // The theme chosen on the Theme row: "light", "dark" or "system"
  const themePref = useThemePreference();

  const setPref = (key: keyof Preferences, value: string) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    // TODO: send the new choice to your backend as well
    savePreferences(next);
  };

  // The Export button
  const exportMyData = () => {
    try {
      downloadMyData();
      showToast("Data Exported", "A copy of your data has been downloaded.");
    } catch {
      showToast("Export Failed", "We couldn't prepare your data. Try again.");
    }
  };

  // The Configure button on each tool of the Integrations screen
  const handleConfigure = (_id: string) => {
    // TODO: open the setup screen for this tool (or connect it) once your
    // backend is ready. `_id` is the tool's id from `integrationApps`.
  };

  // ---- The profile, and the edit screen that changes it ----
  // Read from the browser once, when the page opens
  const [savedProfile, setUser] = useState<Profile>(loadProfile);
  // The name and email of the account: saved at sign up and sign in, and
  // refreshed from the backend when the dashboard opens
  const account = useUser();
  const [firstName = "", ...otherNames] = (account?.name ?? "")
    .trim()
    .split(/\s+/);
  // Phone and picture come from this browser, name and email from the account
  const user: Profile = {
    ...savedProfile,
    firstName,
    lastName: otherNames.join(" "),
    email: account?.email ?? "",
  };
  // The moment of the last login, read once when the page opens
  const [lastLogin] = useState<Date>(loadLastLogin);
  const [editMounted, setEditMounted] = useRefreshState(
    "settings-editMounted",
    false,
  ); // on the page
  const [editShown, setEditShown] = useState(editMounted); // faded in
  const [draft, setDraft] = useRefreshState<Profile>(
    "settings-draft",
    defaultProfile,
  );

  // Messages under the two Update buttons (page and edit screen)
  const [pageError, setPageError] = useState("");
  const [draftError, setDraftError] = useState("");

  const editButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The hidden file pickers behind the two Update buttons
  const pageFileRef = useRef<HTMLInputElement>(null);
  const draftFileRef = useRef<HTMLInputElement>(null);

  const fullName = `${user.firstName} ${user.lastName}`.trim();

  const setField = (key: keyof Profile, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const openEdit = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    // Start from what is saved now
    setDraft(user);
    setDraftError("");
    setEditMounted(true);
    setEditShown(true);
  };

  // Cancel, Escape and tapping outside all close without saving
  const closeEdit = () => {
    setEditShown(false);
    closeTimer.current = setTimeout(() => setEditMounted(false), CLOSE_MS);
    editButtonRef.current?.focus();
  };

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    // TODO: send the changes to your backend, and only run the lines below
    // once it confirms they were saved
    const next: Profile = {
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      photo: draft.photo,
    };
    setUser(next);
    saveProfileToStorage(next);
    closeEdit();
    showToast();
  };

  // The Update button beside the MJ circle: the picture changes and is saved
  // straight away
  const handlePagePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so choosing the same file again still works
    if (!file) return;

    try {
      const photo = await readPhoto(file);
      const next = { ...user, photo };
      setUser(next);

      if (saveProfileToStorage(next)) {
        setPageError("");
        showToast();
      } else {
        setPageError(
          "Picture updated, but this browser couldn't keep it after a refresh.",
        );
      }
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "That picture didn't work.",
      );
    }
  };

  // The Update button inside the edit screen: the picture shows at once and is
  // saved with the rest when Save Changes is pressed
  const handleDraftPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const photo = await readPhoto(file);
      setDraft((prev) => ({ ...prev, photo }));
      setDraftError("");
    } catch (error) {
      setDraftError(
        error instanceof Error ? error.message : "That picture didn't work.",
      );
    }
  };

  // ---- The Delete / Deactivate pop-up ----
  const [confirmKind, setConfirmKind] = useRefreshState<
    "delete" | "deactivate"
  >("settings-confirmKind", "delete");
  const [confirmMounted, setConfirmMounted] = useRefreshState(
    "settings-confirmMounted",
    false,
  ); // on the page
  const [confirmShown, setConfirmShown] = useState(confirmMounted); // faded in
  const [busy, setBusy] = useState(false); // the action is running
  const [confirmError, setConfirmError] = useState("");

  const confirmRef = useRef<HTMLDivElement>(null);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const deactivateButtonRef = useRef<HTMLButtonElement>(null);

  const copy = confirmCopy[confirmKind];

  const openConfirm = (kind: "delete" | "deactivate") => {
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    setConfirmKind(kind);
    setConfirmError("");
    setBusy(false);
    setConfirmMounted(true);
    setConfirmShown(true);
  };

  const closeConfirm = (restoreFocus = true) => {
    setConfirmShown(false);
    confirmTimer.current = setTimeout(() => setConfirmMounted(false), CLOSE_MS);
    if (restoreFocus) {
      (confirmKind === "delete"
        ? deleteButtonRef
        : deactivateButtonRef
      ).current?.focus();
    }
  };

  // Cancel, Escape and tapping outside cancel, unless the action is running
  const cancelConfirm = () => {
    if (!busy) closeConfirm();
  };

  // Shows the success message, then sends the person to the next page
  const finishAccountAction = (title: string, text: string, path: string) => {
    closeConfirm(false);
    showToast(title, text);
    // Left running on purpose even if this page closes first
    setTimeout(() => navigate(path, { replace: true }), REDIRECT_MS);
  };

  // The red button
  const runConfirm = () => {
    if (busy) return;
    setBusy(true);
    setConfirmError("");

    try {
      if (confirmKind === "delete") {
        deleteInBrowser();
        finishAccountAction(
          "Account Deleted",
          "Your account and all of its data have been deleted.",
          AFTER_DELETE_PATH,
        );
      } else {
        deactivateInBrowser();
        finishAccountAction(
          "Account Deactivated",
          "Your profile and activity are hidden. Sign in anytime to reactivate.",
          AFTER_DEACTIVATE_PATH,
        );
      }
    } catch {
      setConfirmError("Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  // ---- The Change Password pop-up ----
  const [pwMounted, setPwMounted] = useRefreshState(
    "settings-pwMounted",
    false,
  ); // on the page
  const [pwShown, setPwShown] = useState(pwMounted); // faded in
  const pwRef = useRef<HTMLDivElement>(null);
  const pwTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pwButtonRef = useRef<HTMLButtonElement>(null);
  // Which of the three boxes are showing what is typed (the eye is "open")
  const [pwVisible, setPwVisible] = useState({
    old: false,
    next: false,
    confirm: false,
  });
  const togglePwVisible = (key: "old" | "next" | "confirm") =>
    setPwVisible((prev) => ({ ...prev, [key]: !prev[key] }));

  // What is typed in the three boxes
  const [pwValues, setPwValues] = useState({ old: "", next: "", confirm: "" });
  const setPwValue = (key: "old" | "next" | "confirm", value: string) =>
    setPwValues((prev) => ({ ...prev, [key]: value }));

  // The Change Password button works only when all three boxes are filled in
  // and the new password is typed the same way in both of its boxes
  const pwFilled =
    pwValues.old !== "" && pwValues.next !== "" && pwValues.confirm !== "";
  const pwMatch = pwValues.next === pwValues.confirm;
  const pwReady = pwFilled && pwMatch;

  const openPassword = () => {
    if (pwTimer.current) clearTimeout(pwTimer.current);
    // Every time it opens, the boxes are empty and what is typed is hidden
    setPwValues({ old: "", next: "", confirm: "" });
    setPwVisible({ old: false, next: false, confirm: false });
    setPwMounted(true);
    setPwShown(true);
  };

  // The X, Escape and tapping outside all close it
  const closePassword = (restoreFocus = true) => {
    setPwShown(false);
    pwTimer.current = setTimeout(() => setPwMounted(false), CLOSE_MS);
    if (restoreFocus) pwButtonRef.current?.focus();
  };

  // ---- The verification code pop-up (opens from Change Password) ----
  const [verifyMounted, setVerifyMounted] = useRefreshState(
    "settings-verifyMounted",
    false,
  ); // on the page
  const [verifyShown, setVerifyShown] = useState(verifyMounted); // faded in
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [focusedBox, setFocusedBox] = useState(-1);
  const verifyRef = useRef<HTMLDivElement>(null);
  const verifyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const codeInputs = useRef<(HTMLInputElement | null)[]>([]);

  const codeComplete = digits.every((d) => d !== "");

  // The Change Password button: the password pop-up fades out, and the code
  // screen takes its place
  const openVerify = () => {
    if (!pwReady) return;
    if (verifyTimer.current) clearTimeout(verifyTimer.current);

    // TODO: ask your backend to send a code to the account's email (user.email)
    setDigits(Array(CODE_LENGTH).fill(""));
    setSeconds(RESEND_SECONDS);
    setFocusedBox(-1);

    closePassword(false);
    setVerifyMounted(true);
    setVerifyShown(true);
  };

  // The X, Escape and tapping outside all cancel, and the password is not changed
  const closeVerify = (restoreFocus = true) => {
    setVerifyShown(false);
    verifyTimer.current = setTimeout(() => setVerifyMounted(false), CLOSE_MS);
    if (restoreFocus) pwButtonRef.current?.focus();
  };

  const handleCodeChange = (index: number, raw: string) => {
    const value = raw.replace(/\D/g, "").slice(-1);

    setDigits((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });

    if (value && index < CODE_LENGTH - 1)
      codeInputs.current[index + 1]?.focus();
  };

  const handleCodeKeyDown = (
    index: number,
    e: ReactKeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      codeInputs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      codeInputs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      e.preventDefault();
      codeInputs.current[index + 1]?.focus();
    }
  };

  // Pasting a whole code fills every box at once
  const handleCodePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);
    if (!pasted) return;

    const next = Array(CODE_LENGTH).fill("");
    pasted.split("").forEach((d, i) => {
      next[i] = d;
    });
    setDigits(next);
    codeInputs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  };

  // "Request a new code"
  const handleResend = () => {
    if (seconds > 0) return;
    setDigits(Array(CODE_LENGTH).fill(""));
    setSeconds(RESEND_SECONDS);
    codeInputs.current[0]?.focus();
    // TODO: ask your backend to send a new code
  };

  // The Proceed button: the code is right, so the password is changed
  const handleProceed = (e: FormEvent) => {
    e.preventDefault();
    if (!codeComplete) return;

    // TODO: send the code (digits.join("")) with pwValues.old and pwValues.next
    // to your backend, and only run the lines below once it confirms
    closeVerify();
    setPwValues({ old: "", next: "", confirm: "" });
    showToast(PASSWORD_TOAST.title, PASSWORD_TOAST.text);
  };

  // While a pop-up is open: the page behind can't scroll
  useEffect(() => {
    if (!editMounted && !confirmMounted && !pwMounted && !verifyMounted) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [editMounted, confirmMounted, pwMounted, verifyMounted]);

  // Focus moves into the pop-up that opens
  useEffect(() => {
    if (editMounted) dialogRef.current?.focus();
  }, [editMounted]);

  useEffect(() => {
    if (confirmMounted) confirmRef.current?.focus();
  }, [confirmMounted]);

  useEffect(() => {
    if (pwMounted) pwRef.current?.focus();
  }, [pwMounted]);

  // The first code box is ready to type in as soon as the code screen opens
  useEffect(() => {
    if (!verifyMounted) return;
    const timer = setTimeout(() => codeInputs.current[0]?.focus(), 60);
    return () => clearTimeout(timer);
  }, [verifyMounted]);

  // Countdown for "Request a new code"
  useEffect(() => {
    if (!verifyMounted || seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [verifyMounted, seconds]);

  // ---- Success message (profile saved, export, account deleted and so on) ----
  const [toastMounted, setToastMounted] = useState(false); // on the page
  const [toastShown, setToastShown] = useState(false); // faded in
  const [toast, setToast] = useState(PROFILE_TOAST);
  const toastTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const showToast = (
    title: string = PROFILE_TOAST.title,
    text: string = PROFILE_TOAST.text,
  ) => {
    toastTimers.current.forEach(clearTimeout);
    toastTimers.current = [
      setTimeout(() => setToastShown(false), TOAST_MS),
      setTimeout(() => setToastMounted(false), TOAST_MS + TOAST_FADE_MS),
    ];
    setToast({ title, text });
    setToastMounted(true);
    setToastShown(true);
  };

  // Clear every pending timer if the page is left
  useEffect(() => {
    return () => {
      toastTimers.current.forEach(clearTimeout);
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (confirmTimer.current) clearTimeout(confirmTimer.current);
      if (pwTimer.current) clearTimeout(pwTimer.current);
      if (verifyTimer.current) clearTimeout(verifyTimer.current);
    };
  }, []);

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F1F4F8]">
      <div className="min-w-0">
        <NavBar />

        {/* On the Notifications, Preferences, Data & Privacy and Integrations
            screens, tablet and desktop start with the title row, so the top
            padding moves into it */}
        <main
          className={`px-4 pt-4 pb-28 md:px-6 md:pb-10 ${
            hasHeader ? "md:pt-0" : "md:pt-9"
          }`}
        >
          {/* Tablet and desktop, on those screens: the title row at the top
              (it goes back to the previous page) */}
          {hasHeader && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="hidden h-[38px] cursor-pointer items-center gap-1 text-[14px] font-medium text-[#121212] md:flex"
            >
              <FiChevronLeft size={16} aria-hidden="true" />
              {current.backLabel}
            </button>
          )}

          {/* Tablet and desktop only: hidden on phones */}
          <h4
            className={`hidden text-[24px] font-medium leading-8 text-[#121212] md:block ${
              hasHeader ? "md:mt-9" : ""
            }`}
          >
            Settings
          </h4>

          {/* Phones only: back to the menu */}
          {screen === "detail" && (
            <button
              type="button"
              onClick={() => setScreen("menu")}
              className={`flex h-8 cursor-pointer items-center text-[14px] text-[#121212] md:hidden ${
                hasHeader ? "gap-2 font-medium" : "gap-1 font-normal"
              }`}
            >
              <FiChevronLeft size={18} aria-hidden="true" />
              {current.backLabel ?? "Settings"}
            </button>
          )}

          {/* The card. Phones: the menu on top (swipe sideways), the content
              under it. From 768px up: the menu on the left, the content on
              the right. On tablet, Preferences, Data & Privacy and
              Integrations have the taller card of the design. */}
          <div
            className={`w-full rounded-3xl bg-white md:flex ${
              hasHeader
                ? "md:mt-[41px] md:pb-0 xl:pb-[26px]"
                : "md:mt-7 md:pb-[52px] xl:pb-[26px]"
            } ${
              isList || isIntegrations ? "md:min-h-[674px] xl:min-h-0" : ""
            } ${screen === "detail" ? "mt-3" : "mt-0"}`}
          >
            {/* ------------------------------ Menu ------------------------------ */}
            <nav
              aria-label="Settings"
              className={`px-4 py-6 mt-2 h-120 md:block md:w-60 md:shrink-0 md:border-r md:border-[#E7F0F8] md:px-6 md:pt-6 md:pb-0 ${
                screen === "detail" ? "hidden" : ""
              }`}
            >
              <ul className="flex flex-col gap-6">
                {tabs.map((tab) => {
                  const isActive = tab.id === activeTab;

                  return (
                    <li key={tab.id}>
                      {/* The active item (on every screen size): a light
                          background and border, with dark text and a dark icon */}
                      <button
                        type="button"
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setScreen("detail");
                        }}
                        className={`flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-left text-[14px] font-normal whitespace-nowrap transition-colors duration-200 ${
                          isActive
                            ? "border-[#E7F0F8] bg-[#F8FAFC] text-[#121212]"
                            : "border-transparent text-[#73818C] hover:bg-[#F8FAFC]"
                        }`}
                      >
                        {tab.icon(isActive)}
                        {tab.label}
                        {/* Phones only: shows that the item opens another screen */}
                        <FiChevronRight
                          size={16}
                          aria-hidden="true"
                          className="ml-auto text-[#73818C] md:hidden"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* ----------------------------- Content ----------------------------- */}
            <div
              className={`min-w-0 flex-1 px-4 md:block md:pr-12 md:pl-6 ${
                isNotify
                  ? "pt-4 pb-5 md:pt-6 md:pb-[65px] xl:pb-7"
                  : isList
                    ? "pt-4 pb-5 md:pt-6 md:pb-10 xl:pt-[62px] xl:pb-[69px]"
                    : isIntegrations
                      ? "pt-4 pb-5 md:pt-6 md:pb-10 xl:pt-[62px] xl:pr-[54px] xl:pb-[87px] xl:pl-[18px]"
                      : "pt-5 pb-5 md:pt-6 md:pb-0"
              } ${screen === "menu" ? "hidden" : ""}`}
            >
              {/* Title, description and the picture. The Notifications,
                  Preferences, Data & Privacy and Integrations screens have no
                  line under their title. */}
              <div
                className={hasHeader ? "" : "border-b border-[#E7F0F8] pb-5"}
              >
                <h2
                  className={`font-medium text-[#121212] ${
                    hasHeader
                      ? "text-[14px] leading-5 md:text-[16px] md:leading-6"
                      : "text-[16px] leading-6"
                  }`}
                >
                  {current.title ?? current.label}
                </h2>
                <p
                  className={`text-[14px] font-normal leading-5 text-[#73818C] ${
                    hasHeader ? "mt-2 md:mt-1" : "mt-1"
                  }`}
                >
                  {current.description}
                </p>

                {activeTab === "account" && (
                  <>
                    <div className="mt-[21px] flex items-center gap-4">
                      <Avatar
                        photo={user.photo}
                        initials={getInitials(user.firstName, user.lastName)}
                      />

                      {/* Opens the picture picker on the device */}
                      <button
                        type="button"
                        onClick={() => pageFileRef.current?.click()}
                        className="h-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC]"
                      >
                        Update
                      </button>

                      <input
                        ref={pageFileRef}
                        type="file"
                        accept="image/*"
                        tabIndex={-1}
                        aria-label="Choose a profile picture"
                        onChange={handlePagePhoto}
                        className="hidden"
                      />
                    </div>

                    {pageError && (
                      <p
                        role="alert"
                        className="mt-2 text-[12px] font-normal leading-4 text-[#E5484D]"
                      >
                        {pageError}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* ------------------------- Notifications ------------------------- */}
              {isNotify &&
                notificationGroups.map((group) => (
                  // A line under each group. On phones the last group has none.
                  <section
                    key={group.id}
                    className="border-b border-[#E7F0F8] pt-8 pb-6 first:pt-4 last:border-b-0 md:pt-[41px] md:pb-[39px] md:first:pt-[42px] md:last:border-b"
                  >
                    <h3 className="text-[14px] font-medium leading-5 text-[#121212]">
                      {group.title}
                    </h3>

                    <div className="mt-6 flex flex-col gap-4 md:mt-[25px]">
                      {group.items.map((item) => {
                        const checked = notify[item.id] === true;

                        return (
                          // The whole row can be tapped. An empty blue box means
                          // off, and a tick means on.
                          <button
                            key={item.id}
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            onClick={() => toggleNotify(item.id)}
                            className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-md text-left text-[14px] leading-[22px] font-normal text-[#73818C] outline-none focus-visible:ring-2 focus-visible:ring-[#1890FF]"
                          >
                            <span className="min-w-0">{item.label}</span>

                            <span
                              aria-hidden="true"
                              className="flex h-[22px] w-3.5 shrink-0 items-center justify-center"
                            >
                              {checked ? (
                                <FiCheck size={14} className="text-[#52647A]" />
                              ) : (
                                <span className="h-2.5 w-3.5 rounded-[3px] border border-[#1890FF]" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}

              {/* --------------------------- Preferences --------------------------- */}
              {/* Phones: each name sits above its value. Tablet and desktop: the
                  name on the left and its value on the right, with a line under
                  the group. */}
              {activeTab === "preferences" && (
                <div className="md:border-b md:border-[#E7F0F8] md:pb-[39px]">
                  <h3 className="mt-10 text-[14px] font-medium leading-5 text-[#121212] md:mt-[46px]">
                    Preferences
                  </h3>

                  <div className="mt-6 flex flex-col gap-6 md:mt-[25px] md:gap-4">
                    {/* Theme: Light, Dark or System (it changes the whole app) */}
                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-4">
                      <p className={rowLabelClass}>Theme</p>

                      <div
                        role="radiogroup"
                        aria-label="Theme"
                        className="flex flex-wrap gap-4"
                      >
                        {(["light", "dark", "system"] as const).map(
                          (option) => {
                            const selected = themePref === option;

                            return (
                              <button
                                key={option}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                onClick={() => setThemePreference(option)}
                                className="flex cursor-pointer items-center gap-2 text-[14px] font-medium leading-[22px] text-[#121212]"
                              >
                                {selected ? (
                                  // Chosen: a blue ring with a blue dot
                                  <span
                                    aria-hidden="true"
                                    className="flex size-3.5 shrink-0 items-center justify-center rounded-full border border-[#1890FF]"
                                  >
                                    <span className="size-1.5 rounded-full bg-[#1890FF]" />
                                  </span>
                                ) : (
                                  // Not chosen: an empty ring in the text colour,
                                  // so it is dark on light mode and light on dark
                                  // mode (the picture file could not change)
                                  <span
                                    aria-hidden="true"
                                    className="size-3.5 shrink-0 rounded-full border border-current text-[#121212]"
                                  />
                                )}
                                {THEME_LABELS[option]}
                              </button>
                            );
                          },
                        )}
                      </div>
                    </div>

                    {/* Language */}
                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-4">
                      <p className={rowLabelClass}>Language</p>
                      <PrefSelect
                        label="Language"
                        value={prefs.language}
                        options={languageOptions}
                        onChange={(value) => setPref("language", value)}
                      />
                    </div>

                    {/* Time Zone */}
                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-4">
                      <p className={rowLabelClass}>Time Zone</p>
                      <PrefSelect
                        label="Time Zone"
                        value={prefs.timeZone}
                        options={timeZoneOptions}
                        onChange={(value) => setPref("timeZone", value)}
                      />
                    </div>

                    {/* Data Refreshed Rate */}
                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-4">
                      <p className={rowLabelClass}>Data Refreshed Rate</p>
                      <PrefSelect
                        label="Data Refreshed Rate"
                        value={prefs.refresh}
                        options={refreshOptions}
                        onChange={(value) => setPref("refresh", value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ------------------------- Data & Privacy ------------------------- */}
              {activeTab === "privacy" && (
                <div className="md:border-b md:border-[#E7F0F8] md:pb-[39px]">
                  <h3 className="mt-10 text-[14px] font-medium leading-5 text-[#121212] md:mt-[46px]">
                    Data Retention
                  </h3>

                  <div className="mt-7 flex flex-col gap-7 md:mt-[27px] md:gap-0">
                    {/* Data retention period (a bordered box on tablet and desktop) */}
                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between md:gap-4">
                      <p className={rowLabelClass}>Data retention period</p>
                      <PrefSelect
                        boxed
                        label="Data retention period"
                        value={prefs.retention}
                        options={retentionOptions}
                        onChange={(value) => setPref("retention", value)}
                      />
                    </div>

                    {/* Data export */}
                    <div className="flex flex-col gap-6 md:mt-[26px] md:flex-row md:items-center md:justify-between md:gap-4">
                      <p className={rowLabelClass}>Data export</p>
                      <p className="text-[14px] font-medium leading-[22px] text-[#121212]">
                        Download a copy of your data
                      </p>
                    </div>

                    {/* The Export button (on the right on tablet and desktop) */}
                    <div className="md:mt-6 md:flex md:justify-end">
                      <button
                        type="button"
                        onClick={exportMyData}
                        className="flex h-8 w-fit min-w-22 cursor-pointer items-center gap-2.5 rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal whitespace-nowrap text-white hover:bg-[#096DD9]"
                      >
                        Export
                        <GoDownload
                          aria-hidden="true"
                          className="size-4 shrink-0"
                        />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* --------------------------- Integrations --------------------------- */}
              {/* The four tool cards: one under the other on phones, two across
                  on tablet and desktop. The title and description above come
                  from the Integrations entry in `tabs`. */}
              {isIntegrations && (
                <div className="mt-8 grid grid-cols-1 gap-12 md:mt-5 md:grid-cols-2 md:gap-x-8 md:gap-y-5">
                  {integrationApps.map((app) => (
                    <div
                      key={app.id}
                      // The connected tool has a green border. min-h (not a fixed
                      // height) lets the card grow when the text wraps.
                      className={`flex min-h-46.25 min-w-0 flex-col rounded-2xl border p-6 ${
                        app.connected ? "border-[#1F6E3D]" : "border-[#E7F0F8]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <img
                          src={app.logo}
                          alt=""
                          className="size-6 shrink-0 object-contain"
                        />

                        <span
                          className={`flex h-5.5 shrink-0 items-center justify-center rounded-lg px-2 text-[12px] font-normal whitespace-nowrap ${
                            app.connected
                              ? "w-19.25 bg-[#E9F7EE] text-[#1F6E3D]"
                              : "w-24.75 bg-[#E7F0F8] text-[#73818C]"
                          }`}
                        >
                          {app.connected ? "Connected" : "Not Connected"}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-col gap-1.5">
                        <h4 className="text-[16px] font-medium leading-6 text-[#121212]">
                          {app.name}
                        </h4>

                        <p className="text-[14px] font-normal leading-5.5 text-[#73818C]">
                          {app.description}
                        </p>
                      </div>

                      {/* mt-auto keeps the Configure buttons level when one
                          card in a row has more text than the other */}
                      <div className="mt-auto pt-4">
                        <button
                          type="button"
                          onClick={() => handleConfigure(app.id)}
                          className={`flex h-8 min-w-27.25 cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#E7F0F8] bg-[#F8FAFC] px-3 py-1.25 text-[14px] font-normal ${
                            app.connected ? "text-[#121212]" : "text-[#73818C]"
                          }`}
                        >
                          Configure
                          <IoArrowForwardOutline aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "account" && (
                <>
                  {/* Basic Info */}
                  <section className="border-b border-[#E7F0F8] pt-[22px] pb-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[14px] font-medium leading-5 text-[#121212]">
                        Basic Info
                      </h3>

                      {/* Opens the edit screen */}
                      <button
                        ref={editButtonRef}
                        type="button"
                        aria-haspopup="dialog"
                        aria-expanded={editMounted}
                        onClick={openEdit}
                        className="flex cursor-pointer items-center gap-2 text-[14px] font-normal text-[#1890FF]"
                      >
                        Edit
                        <FiEdit2 size={13} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-[25px] flex flex-col gap-[18px]">
                      <InfoRow label="Full Name">
                        <p className="text-[#121212]">{fullName}</p>
                      </InfoRow>

                      <InfoRow label="Email">
                        <div className="flex min-w-0 items-center gap-3.5">
                          <p className="truncate text-[#121212]">
                            {user.email}
                          </p>
                          <FiCheck
                            size={16}
                            aria-label="Verified"
                            className="shrink-0 text-[#1F6E3D]"
                          />
                        </div>
                      </InfoRow>

                      <InfoRow label="Phone">
                        <p className="text-[#121212]">{user.phone || "---"}</p>
                      </InfoRow>
                    </div>
                  </section>

                  {/* Account Security */}
                  <section className="border-b border-[#E7F0F8] pt-[22px] pb-5 xl:pb-6">
                    <h3 className="text-[14px] font-medium leading-5 text-[#121212]">
                      Account Security
                    </h3>

                    <div className="mt-[25px] flex items-center justify-between gap-4">
                      <p className="text-[14px] font-normal leading-5 text-[#73818C]">
                        Last Login
                      </p>
                      {/* The real login time, in the person's own timezone.
                          Narrow on purpose: the time drops to a second line. */}
                      <time
                        dateTime={lastLogin.toISOString()}
                        className="block w-[119px] shrink-0 text-[14px] font-normal leading-[22px] text-[#121212]"
                      >
                        {formatLogin(lastLogin)}
                      </time>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-4 xl:mt-7">
                      <p className="text-[14px] font-normal leading-[22px] text-[#73818C]">
                        Change your password if you suspect unauthorized
                        activity.
                      </p>

                      {/* Opens the Change Password pop-up */}
                      <button
                        ref={pwButtonRef}
                        type="button"
                        aria-haspopup="dialog"
                        aria-expanded={pwMounted}
                        onClick={openPassword}
                        className="h-8 shrink-0 cursor-pointer rounded-lg border border-[#E7F0F8] bg-[#F8FAFC] px-3 text-[14px] font-normal text-[#73818C] hover:bg-[#F1F4F8]"
                      >
                        Change Password
                      </button>
                    </div>
                  </section>

                  {/* Danger Zone */}
                  <section className="pt-[25px] pb-4 md:pb-0">
                    <h3 className="text-[14px] font-medium leading-5 text-[#E5484D]">
                      Danger Zone
                    </h3>

                    <div className="mt-[17px] flex flex-wrap items-center gap-4">
                      {/* Each button opens its pop-up */}
                      <button
                        ref={deleteButtonRef}
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => openConfirm("delete")}
                        className="h-8 cursor-pointer rounded-lg px-3 text-[14px] font-normal text-[#73818C] hover:bg-[#F8FAFC]"
                      >
                        Delete Account
                      </button>
                      <button
                        ref={deactivateButtonRef}
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => openConfirm("deactivate")}
                        className="h-8 cursor-pointer rounded-lg px-3 text-[14px] font-normal text-[#73818C] hover:bg-[#F8FAFC]"
                      >
                        Deactivate Account
                      </button>
                    </div>
                  </section>
                </>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* ------------------------- Edit profile screen ------------------------- */}
      {editMounted && (
        <div
          // Tapping the dark area outside cancels
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeEdit();
          }}
          className={`fixed inset-0 z-50 flex items-end justify-center bg-[#121212]/60 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none md:items-center md:p-6 ${
            editShown ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-title"
            tabIndex={-1}
            onKeyDown={(e) => handlePopupKeys(e, dialogRef.current, closeEdit)}
            // Phones: a full-width sheet that nearly fills the screen.
            // Tablet and desktop: a centred card.
            className={`max-h-[calc(100dvh-1.75rem)] w-full overflow-y-auto rounded-t-3xl bg-white px-5 pt-6 pb-6 outline-none transition-[opacity,transform] duration-200 starting:translate-y-6 starting:opacity-0 motion-reduce:transition-none md:max-h-[calc(100dvh-3rem)] md:max-w-[480px] md:rounded-3xl md:starting:translate-y-0 md:starting:scale-95 ${
              editShown
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-6 opacity-0 md:translate-y-0 md:scale-95"
            }`}
          >
            <h2
              id="edit-profile-title"
              className="text-[16px] font-medium leading-6 text-[#121212]"
            >
              Upload Profile Information
            </h2>
            <p className="mt-1 text-[14px] font-normal leading-5 text-[#52647A]">
              Keep your information up to date.
            </p>

            {/* The picture, with its Update button */}
            <div className="mt-9 flex items-center gap-4">
              <Avatar
                photo={draft.photo}
                initials={getInitials(draft.firstName, draft.lastName)}
              />

              <button
                type="button"
                onClick={() => draftFileRef.current?.click()}
                className="h-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-3 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC]"
              >
                Update
              </button>

              <input
                ref={draftFileRef}
                type="file"
                accept="image/*"
                tabIndex={-1}
                aria-label="Choose a profile picture"
                onChange={handleDraftPhoto}
                className="hidden"
              />
            </div>

            {draftError && (
              <p
                role="alert"
                className="mt-2 text-[12px] font-normal leading-4 text-[#E5484D]"
              >
                {draftError}
              </p>
            )}

            <form onSubmit={saveProfile} className="mt-6">
              <div className="flex flex-col gap-5">
                {/* First name + last name */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex min-w-0 flex-col gap-2">
                    <label htmlFor="edit-first-name" className={labelClass}>
                      First Name
                    </label>
                    <input
                      id="edit-first-name"
                      type="text"
                      autoComplete="given-name"
                      placeholder="First Name"
                      value={draft.firstName}
                      readOnly
                      className={`${fieldClass} cursor-not-allowed text-[#73818C]`}
                    />
                  </div>

                  <div className="flex min-w-0 flex-col gap-2">
                    <label htmlFor="edit-last-name" className={labelClass}>
                      Last Name
                    </label>
                    <input
                      id="edit-last-name"
                      type="text"
                      autoComplete="family-name"
                      placeholder="Last Name"
                      value={draft.lastName}
                      readOnly
                      className={`${fieldClass} cursor-not-allowed text-[#73818C]`}
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="flex flex-col gap-2">
                  <label htmlFor="edit-email" className={labelClass}>
                    Email Address
                  </label>
                  <input
                    id="edit-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter Email Address"
                    value={draft.email}
                    readOnly
                    className={`${fieldClass} cursor-not-allowed text-[#73818C]`}
                  />
                </div>

                {/* Phone */}
                <div className="flex flex-col gap-2">
                  <label htmlFor="edit-phone" className={labelClass}>
                    Phone Number
                  </label>
                  <input
                    id="edit-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="Enter Number"
                    value={draft.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    className={fieldClass}
                  />
                </div>
              </div>

              {/* Cancel and Save Changes */}
              <div className="mt-6 flex justify-end gap-4">
                <button
                  type="button"
                  onClick={closeEdit}
                  className="h-8 cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-4 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="h-8 cursor-pointer rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 text-[14px] font-normal text-white hover:bg-[#096DD9] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- Delete / Deactivate account pop-up ----------------- */}
      {confirmMounted && (
        <div
          // Tapping the dark area outside cancels
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) cancelConfirm();
          }}
          className={`fixed inset-0 z-50 flex items-end justify-center bg-[#121212]/60 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none md:items-center md:p-6 ${
            confirmShown ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            ref={confirmRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-text"
            tabIndex={-1}
            onKeyDown={(e) =>
              handlePopupKeys(e, confirmRef.current, cancelConfirm)
            }
            // Phones: a full-width sheet at the bottom, with round top corners.
            // Tablet and desktop: a centred card.
            className={`w-full rounded-t-3xl bg-white px-4 pt-12 pb-6 outline-none transition-[opacity,transform] duration-200 starting:translate-y-6 starting:opacity-0 motion-reduce:transition-none md:max-w-[400px] md:rounded-3xl md:px-6 md:starting:translate-y-0 md:starting:scale-95 ${
              confirmShown
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-6 opacity-0 md:translate-y-0 md:scale-95"
            }`}
          >
            <div className="flex flex-col items-center text-center">
              {/* The round pink icon */}
              <span className="flex size-14 items-center justify-center rounded-full bg-[#FCE4E2] text-[#D9534F]">
                <copy.icon size={24} aria-hidden="true" />
              </span>

              <h2
                id="confirm-title"
                className="mt-8 text-[16px] font-medium leading-6 text-[#121212]"
              >
                {copy.title}
              </h2>

              <p
                id="confirm-text"
                className="mt-3 text-[14px] font-normal leading-5 text-[#73818C]"
              >
                {copy.text}
              </p>
            </div>

            {confirmError && (
              <p
                role="alert"
                className="mt-4 text-center text-[12px] font-normal leading-4 text-[#E5484D]"
              >
                {confirmError}
              </p>
            )}

            {/* Cancel and the red action button */}
            <div className="mt-12 grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={cancelConfirm}
                disabled={busy}
                className="h-8 w-full cursor-pointer rounded-lg border border-[#E7F0F8] bg-white px-4 text-[14px] font-normal text-[#121212] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={runConfirm}
                disabled={busy}
                className="h-8 w-full cursor-pointer rounded-lg bg-[#D9534F] px-4 text-[14px] font-normal text-white hover:bg-[#C9423E] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {busy ? copy.working : copy.action}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------ Success toast ------------------------------ */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex justify-center xl:justify-end"
      >
        {toastMounted && (
          <div
            className={`pointer-events-auto flex w-full max-w-[380px] items-start gap-3 rounded-2xl border border-[#E7F0F8] bg-white p-4 shadow-[0_8px_24px_#040C4229] transition-[opacity,transform] duration-300 starting:-translate-y-3 starting:opacity-0 motion-reduce:transition-none ${
              toastShown
                ? "translate-y-0 opacity-100"
                : "-translate-y-3 opacity-0"
            }`}
          >
            <FiCheckCircle
              size={18}
              aria-hidden="true"
              className="mt-px shrink-0 text-[#121212]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium leading-5 text-[#121212]">
                {toast.title}
              </p>
              <p className="mt-1 text-[14px] font-normal leading-5 text-[#73818C]">
                {toast.text}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ----------------------- Change Password pop-up ----------------------- */}
      {pwMounted && (
        <div
          // Tapping the dark area outside closes it
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closePassword();
          }}
          // Centred on every screen size (p-4 keeps it off the screen edges)
          className={`fixed inset-0 z-50 flex items-center justify-center bg-[#121212]/60 p-4 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none md:p-6 ${
            pwShown ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            ref={pwRef}
            role="dialog"
            aria-modal="true"
            aria-label="Change Password"
            tabIndex={-1}
            onKeyDown={(e) => handlePopupKeys(e, pwRef.current, closePassword)}
            className={`w-140 min-h-114 max-w-full rounded-3xl p-6 gap-6 bg-white outline-none transition-[opacity,transform] duration-200 starting:scale-95 starting:opacity-0 motion-reduce:transition-none ${
              pwShown ? "scale-100 opacity-100" : "scale-95 opacity-0"
            }`}
          >
            <div className="flex w-lg max-w-full justify-between">
              <h2 className="font-medium text-[#121212] text-[16px]">
                Change Password
              </h2>

              <button
                type="button"
                onClick={() => closePassword()}
                aria-label="Close"
                className="cursor-pointer"
              >
                <img src={cancel} alt="" />
              </button>
            </div>

            <div className="mt-6 gap-4.75">
              <div className="gap-2">
                <h4 className="font-medium text-[#121212] text-[16px]">
                  Old Password
                </h4>

                <div className="relative flex mt-4">
                  <input
                    type={pwVisible.old ? "text" : "password"}
                    placeholder="Enter Old Password"
                    autoComplete="current-password"
                    value={pwValues.old}
                    onChange={(e) => setPwValue("old", e.target.value)}
                    className="w-full h-11 rounded-xl border
               border-[#E7F0F8] py-2.75 px-4 bg-[#F8FAFC] placeholder:text-[#C6CCD3] text-[14px] font-medium"
                  />

                  {/* The eye: closed = hidden, open = showing what is typed */}
                  <button
                    type="button"
                    onClick={() => togglePwVisible("old")}
                    aria-label={
                      pwVisible.old ? "Hide password" : "Show password"
                    }
                    aria-pressed={pwVisible.old}
                    className="absolute right-3 top-3.5 flex size-4 cursor-pointer items-center justify-center"
                  >
                    {pwVisible.old ? <RiEyeLine /> : <RiEyeCloseLine />}
                  </button>
                </div>
              </div>

              <div className="gap-2 mt-6">
                <h4 className="font-medium text-[#121212] text-[16px]">
                  New Password
                </h4>

                <div className="relative flex mt-4">
                  <input
                    type={pwVisible.next ? "text" : "password"}
                    placeholder="New Password"
                    autoComplete="new-password"
                    value={pwValues.next}
                    onChange={(e) => setPwValue("next", e.target.value)}
                    className="w-full h-11 rounded-xl border
               border-[#E7F0F8] py-2.75 px-4 bg-[#F8FAFC] placeholder:text-[#C6CCD3] text-[14px] font-medium"
                  />

                  {/* The eye: closed = hidden, open = showing what is typed */}
                  <button
                    type="button"
                    onClick={() => togglePwVisible("next")}
                    aria-label={
                      pwVisible.next ? "Hide password" : "Show password"
                    }
                    aria-pressed={pwVisible.next}
                    className="absolute right-3 top-3.5 flex size-4 cursor-pointer items-center justify-center"
                  >
                    {pwVisible.next ? <RiEyeLine /> : <RiEyeCloseLine />}
                  </button>
                </div>
              </div>

              <div className="gap-2 mt-6">
                <h4 className="font-medium text-[#121212] text-[16px]">
                  Confirm Password
                </h4>

                <div className="relative flex mt-4">
                  <input
                    type={pwVisible.confirm ? "text" : "password"}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    value={pwValues.confirm}
                    onChange={(e) => setPwValue("confirm", e.target.value)}
                    className="w-full h-11 rounded-xl border
               border-[#E7F0F8] py-2.75 px-4 bg-[#F8FAFC] placeholder:text-[#C6CCD3] text-[14px] font-medium"
                  />

                  {/* The eye: closed = hidden, open = showing what is typed */}
                  <button
                    type="button"
                    onClick={() => togglePwVisible("confirm")}
                    aria-label={
                      pwVisible.confirm ? "Hide password" : "Show password"
                    }
                    aria-pressed={pwVisible.confirm}
                    className="absolute right-3 top-3.5 flex size-4 cursor-pointer items-center justify-center"
                  >
                    {pwVisible.confirm ? <RiEyeLine /> : <RiEyeCloseLine />}
                  </button>
                </div>

                {pwValues.confirm !== "" && !pwMatch && (
                  <p
                    role="alert"
                    className="mt-2 text-[12px] font-normal leading-4 text-[#E5484D]"
                  >
                    Passwords don't match.
                  </p>
                )}
              </div>
            </div>

            {/* Same width as the boxes above (both fill the pop-up). It can
                only be clicked once all three boxes are filled in; it then
                opens the verification code screen. */}
            <button
              type="button"
              onClick={openVerify}
              disabled={!pwReady}
              className="bg-[#1890FF] text-white w-full mt-6 h-8 rounded-lg
             py-1.25 px-3 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              Change Password
            </button>
          </div>
        </div>
      )}

      {/* ----------------------- Verification code pop-up ----------------------- */}
      {verifyMounted && (
        <div
          // Tapping the dark area outside cancels
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeVerify();
          }}
          className={`fixed inset-0 z-50 flex items-end justify-center bg-[#121212]/60 transition-opacity duration-200 starting:opacity-0 motion-reduce:transition-none md:items-center md:p-6 ${
            verifyShown ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            ref={verifyRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="verify-title"
            aria-describedby="verify-text"
            tabIndex={-1}
            onKeyDown={(e) =>
              handlePopupKeys(e, verifyRef.current, closeVerify)
            }
            // Phones: a full-width sheet at the bottom, with round top corners.
            // Tablet and desktop: a centred card.
            className={`w-full rounded-t-3xl bg-white px-4 pt-7 pb-12 outline-none transition-[opacity,transform] duration-200 starting:translate-y-6 starting:opacity-0 motion-reduce:transition-none md:max-w-[400px] md:rounded-3xl md:starting:translate-y-0 md:starting:scale-95 ${
              verifyShown
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-6 opacity-0 md:translate-y-0 md:scale-95"
            }`}
          >
            {/* Title, the email the code was sent to, and the X */}
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2
                  id="verify-title"
                  className="text-[20px] font-medium leading-7 text-[#121212]"
                >
                  We sent you a Code
                </h2>
                <p
                  id="verify-text"
                  className="mt-2 text-[14px] font-normal leading-5 text-[#73818C]"
                >
                  Enter the verification code sent to:
                </p>
                <p className="mt-1 break-all text-[14px] font-normal leading-5 text-[#121212]">
                  {user.email}
                </p>
              </div>

              <button
                type="button"
                onClick={() => closeVerify()}
                aria-label="Close"
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E7F0F8] bg-white text-[#121212] hover:bg-[#F8FAFC]"
              >
                <FiX size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleProceed}>
              {/* The code: a dash in each place until a digit is typed */}
              <div
                role="group"
                aria-label="Verification code"
                className="mt-8 flex h-[75px] items-center justify-center gap-3 rounded-2xl border border-[#F1F4F8] bg-white px-3 min-[360px]:gap-4"
              >
                {digits.map((digit, index) => (
                  <div key={index} className="relative h-10 w-10 shrink-0">
                    <input
                      ref={(el) => {
                        codeInputs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      value={digit}
                      aria-label={`Digit ${index + 1}`}
                      onChange={(e) => handleCodeChange(index, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(index, e)}
                      onPaste={handleCodePaste}
                      onFocus={(e) => {
                        e.target.select();
                        setFocusedBox(index);
                      }}
                      onBlur={() => setFocusedBox(-1)}
                      className="relative z-10 h-10 w-full bg-transparent text-center text-[20px] font-medium text-[#121212] outline-none"
                    />

                    {!digit && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full transition-colors duration-200 ${
                          focusedBox === index ? "bg-[#1890FF]" : "bg-[#E7F0F8]"
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* Works only when every place has a digit */}
              <button
                type="submit"
                disabled={!codeComplete}
                className="mt-6 flex h-9 w-full cursor-pointer items-center justify-center rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 text-[14px] font-normal text-white hover:bg-[#096DD9] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Proceed
              </button>
            </form>

            <p className="mt-9 text-center text-[14px] font-normal leading-5 text-[#73818C]">
              Didn't get the code?{" "}
              {seconds > 0 ? (
                <span>Request a new code in {seconds}s</span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  className="cursor-pointer font-normal text-[#1890FF]"
                >
                  Request a new code
                </button>
              )}
            </p>
          </div>
        </div>
      )}

      <div></div>
    </div>
  );
};

export default Settings;
