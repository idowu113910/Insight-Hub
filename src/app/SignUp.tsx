import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type {
  ClipboardEvent,
  ComponentType,
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  SVGProps,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import gsap from "gsap";
import * as Flags from "country-flag-icons/react/3x2";
import { getCountries, getCountryCallingCode } from "libphonenumber-js";
import type { CountryCode } from "libphonenumber-js";
import { FcGoogle } from "react-icons/fc";
import { FaApple } from "react-icons/fa";
import { GoCheck, GoChevronDown } from "react-icons/go";
import { BsEye, BsEyeSlash } from "react-icons/bs";
import { IoArrowBackOutline } from "react-icons/io5";
import logo from "../assets/logo.svg";
import dollar from "../assets/dollar sign.svg";
import c2 from "../assets/chart 2.svg";
import { saveUser } from "../layout/UserState";

/* ========================================================================== */
/*                                  AUTH API                                  */
/* ========================================================================== */

// Used when VITE_API_URL is not set, e.g. it was not added on the hosting site
const DEFAULT_API_URL = "https://insighthub-backend-8f6u.onrender.com";

// Reads VITE_API_URL and repairs the usual mistakes: quotes, a missing
// "https://", a slash or "/api/auth" at the end, or localhost on the live site
const getApiBaseUrl = () => {
  let url = ((import.meta.env.VITE_API_URL as string | undefined) ?? "")
    .trim()
    .replace(/^["']+|["';]+$/g, "");

  let isLocal = /^(https?:\/\/)?(localhost|127\.0\.0\.1)/i.test(url);

  if (!url || (import.meta.env.PROD && isLocal)) {
    url = DEFAULT_API_URL;
    isLocal = false;
  }

  if (!/^https?:\/\//i.test(url)) {
    url = `${isLocal ? "http" : "https"}://${url}`;
  }

  // A live https site is not allowed to call an http address
  if (import.meta.env.PROD) url = url.replace(/^http:/i, "https:");

  return url.replace(/\/+$/, "").replace(/\/api(\/auth)?$/i, "");
};

// Register, verify and resend all use this one address
const API_URL = `${getApiBaseUrl()}/api/auth`;

// A sleeping server can take a while to answer the first request
const REQUEST_TIMEOUT_MS = 60_000;

// Where the login token is saved, if the backend sends one back
// (the backend currently signs you in with a cookie instead)
const TOKEN_KEY = "insightshub-token";

type RegisterDetails = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  business: string;
  tag: string;
  password: string;
  confirmPassword: string;
};

// The request bodies. They use the exact field names the backend reads in
// authController.js. If the backend changes, change them HERE only.
const registerBody = (details: RegisterDetails) => ({
  firstName: details.firstName,
  lastName: details.lastName,
  email: details.email,
  businessType: details.business, // backend field: businessType
  tags: details.tag ? [details.tag] : [], // backend field: tags (an array)
  password: details.password,
  confirmPassword: details.confirmPassword, // required by the backend
  // The backend does not read these two yet, so they are ignored until you
  // add them to the user model and the register controller
  phone: details.phone || undefined,
  country: details.country,
});
const verifyBody = (email: string, code: string) => ({ email, code });
const resendBody = (email: string) => ({ email });

type ApiResponse = {
  success?: boolean;
  message?: string;
  error?: string;
  errors?: (string | { message?: string; msg?: string })[];
  token?: string;
  accessToken?: string;
  data?: { token?: string; accessToken?: string };
};

const postAuth = async (
  endpoint: "register" | "verify-account" | "resend-verification",
  body: object,
): Promise<ApiResponse> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(`${API_URL}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
      // Lets the browser keep the login cookie the backend sets after verify
      credentials: "include",
    });
  } catch {
    throw new Error(
      controller.signal.aborted
        ? "The server took too long to respond. Please try again."
        : "Could not reach the server. Check your connection and try again.",
    );
  } finally {
    clearTimeout(timer);
  }

  const data = ((await response.json().catch(() => null)) ?? {}) as ApiResponse;

  if (!response.ok || data.success === false) {
    const first = Array.isArray(data.errors) ? data.errors[0] : undefined;
    const detail =
      typeof first === "string" ? first : (first?.message ?? first?.msg);

    throw new Error(
      detail ||
        data.message ||
        data.error ||
        `Request failed (${response.status}). Please try again.`,
    );
  }

  return data;
};

const getErrorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";

// The password checklist: add, remove or edit rules here and the list follows
const passwordRules = [
  { label: "8 characters", test: (p: string) => p.length >= 8 },
  { label: "Uppercase", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Lowercase", test: (p: string) => /[a-z]/.test(p) },
  { label: "Number", test: (p: string) => /\d/.test(p) },
  { label: "Special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

// Hides the app footer (the one in parts/Footer, rendered by AppLayout) while
// the verify screen is showing. It targets the data-app-footer attribute added
// in Footer.tsx.
const HIDE_FOOTER_CSS = "[data-app-footer] { display: none !important; }";

/* ========================================================================== */
/*                         COUNTRIES: NAME, CODE, FLAG                        */
/* ========================================================================== */

interface Country {
  iso: CountryCode; // e.g. "NG"
  name: string; // e.g. "Nigeria"
  dial: string; // e.g. "+234"
}

// Country names come from the browser, so there is no list to type out
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

// Every country, sorted A to Z. The dial code is looked up from the country,
// because some codes are shared (+1 is the US, Canada and others).
const countries: Country[] = getCountries()
  .map((iso) => ({
    iso,
    name: regionNames.of(iso) ?? iso,
    dial: `+${getCountryCallingCode(iso)}`,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const flagMap = Flags as unknown as Record<
  string,
  ComponentType<SVGProps<SVGSVGElement>>
>;

// A flag, or an empty space of the same width so the rows stay aligned
const FlagIcon = ({ iso }: { iso: string }) => {
  const Flag = flagMap[iso];
  if (!Flag) return <span className="w-5 shrink-0" />;

  return (
    <Flag
      aria-hidden="true"
      className="aspect-[3/2] w-5 shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"
    />
  );
};

// These must match BUSINESS_TYPES and USER_TAGS in models/userModel.js exactly
// (same spelling and capital letters), or the backend rejects them
const businessTypes = [
  "Retail",
  "E-commerce",
  "Finance",
  "Healthcare",
  "Education",
  "Technology",
  "Other",
];
const tagOptions = ["Marketing", "Sales", "Operations", "Product", "Support"];

// "Trusted by" row on the desktop panel: placeholder names, replace with real logos
const trustedBy = ["Google", "Google", "Google", "Google"];

// The small coloured squares floating in the dots (desktop panel)
const squares = [
  { left: "9.3%", top: 56, size: 11, color: "#9CA3AF" },
  { left: "58.9%", top: 48, size: 13, color: "#5B87D8" },
  { left: "80.5%", top: 101, size: 12, color: "#9B87F5" },
  { left: "49.4%", top: 127, size: 10, color: "#9CA3AF" },
  { left: "24.1%", top: 182, size: 10, color: "#9CA3AF" },
  { left: "60.3%", top: 195, size: 12, color: "#4BB0D0" },
  { left: "94.8%", top: 156, size: 10, color: "#9CA3AF" },
];

// Points for the performance chart, drawn on an 800 x 350 canvas
const darkLine: [number, number][] = [
  [52, 195],
  [95, 181],
  [125, 229],
  [145, 233],
  [180, 222],
  [221, 214],
  [262, 184],
  [326, 181],
  [360, 183],
  [419, 117],
  [477, 119],
  [517, 90],
  [558, 141],
  [611, 126],
  [666, 159],
  [721, 128],
  [773, 121],
];

const dashedLine: [number, number][] = [
  [52, 236],
  [105, 185],
  [232, 191],
  [322, 140],
  [380, 227],
  [457, 229],
  [514, 176],
  [576, 193],
  [616, 115],
  [686, 110],
  [773, 78],
];

const toPath = (points: [number, number][]) =>
  "M" + points.map(([px, py]) => `${px} ${py}`).join(" L");

// Shared looks
const labelClass = "text-[14px] font-medium leading-5 text-[#121212]";
const fieldClass =
  "h-11 w-full min-w-0 rounded-xl border border-[#E7F0F8] bg-[#F8FAFC] px-4 text-[14px] font-medium text-[#121212] outline-none placeholder:text-[#C6CCD3] focus:border-[#1890FF]";
const socialClass =
  "flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E7F0F8] bg-[#F1F4F8] px-4 text-[14px] font-normal text-[#121212] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]";

/* ========================================================================== */
/*                           ANIMATED DROPDOWN (GSAP)                         */
/* ========================================================================== */
// A drop-in replacement for <select> (Business Type, Tags). The list slides
// down when it opens and slides back up when it closes. It works with the
// mouse, touch and keyboard:
//   Arrow keys move, Enter or Space pick, Escape closes, Home/End jump.

type DropdownProps = {
  id: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  invalid?: boolean;
};

const Dropdown = ({
  id,
  value,
  options,
  onChange,
  placeholder = "",
  ariaLabel,
  invalid = false,
}: DropdownProps) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const firstRun = useRef(true);

  const listId = `${id}-list`;

  // Builds the slide animation once. It plays forward to open the list and
  // backward to close it, so both directions always match, even if the box is
  // tapped again halfway through.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const tween = gsap.fromTo(
      panel,
      { height: 0, autoAlpha: 0, y: -8 },
      {
        height: "auto",
        autoAlpha: 1,
        y: 0,
        duration: reduceMotion ? 0 : 0.35,
        ease: "power3.out",
        paused: true,
      },
    );
    tweenRef.current = tween;

    return () => {
      tween.kill();
      tweenRef.current = null;
    };
  }, []);

  // Open: slide down. Close: slide back up (a little faster).
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const tween = tweenRef.current;
    if (!tween) return;

    if (open) tween.timeScale(1).play();
    else tween.timeScale(1.4).reverse();
  }, [open]);

  // Tapping anywhere outside closes the list
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Keeps the highlighted option visible when moving with the arrow keys
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const list = listRef.current;
    const item = list?.children[activeIndex] as HTMLElement | undefined;
    if (!list || !item) return;

    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = bottom - list.clientHeight;
    }
  }, [open, activeIndex]);

  const openList = () => {
    setActiveIndex(Math.max(options.indexOf(value), 0));
    setOpen(true);
  };

  const closeList = () => setOpen(false);

  const choose = (option: string) => {
    onChange(option);
    setOpen(false);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) openList();
        else setActiveIndex((i) => Math.min(i + 1, options.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) openList();
        else setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Home":
        if (open) {
          e.preventDefault();
          setActiveIndex(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setActiveIndex(options.length - 1);
        }
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (!open) openList();
        else if (activeIndex >= 0) choose(options[activeIndex]);
        else closeList();
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          closeList();
        }
        break;
      case "Tab":
        if (open) closeList();
        break;
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
        }
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={onKeyDown}
        // Stops the Space key from also "clicking" the button when released
        onKeyUp={(e) => {
          if (e.key === " ") e.preventDefault();
        }}
        className={`flex h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border bg-[#F8FAFC] px-4 text-left text-[14px] font-medium outline-none transition-colors ${
          invalid
            ? "border-[#E74C3C]"
            : open
              ? "border-[#1890FF]"
              : "border-[#E7F0F8] focus-visible:border-[#1890FF]"
        }`}
      >
        <span
          className={`truncate ${value ? "text-[#121212]" : "text-[#C6CCD3]"}`}
        >
          {value || placeholder}
        </span>
        <GoChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-[#121212] transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Hidden until GSAP takes over, so it never flashes on screen */}
      <div
        ref={panelRef}
        className="invisible absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-[#E7F0F8] bg-white shadow-[0_8px_24px_#040C4214]"
      >
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="relative max-h-56 overflow-y-auto overscroll-contain p-1.5"
        >
          {options.map((option, index) => (
            <li
              key={option}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={option === value}
              // Keeps the keyboard focus on the box while an option is tapped
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(option)}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] font-medium ${
                index === activeIndex ? "bg-[#F1F4F8]" : ""
              } ${option === value ? "text-[#1890FF]" : "text-[#121212]"}`}
            >
              <span className="truncate">{option}</span>
              {option === value && (
                <GoCheck aria-hidden="true" className="size-4 shrink-0" />
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

/* ========================================================================== */
/*                       COUNTRY DROPDOWN (flags + search)                    */
/* ========================================================================== */
// Lives inside the phone box and shows the selected flag and dial code. The
// list has a search box at the top and opens under the whole phone box, which
// must be `relative`. Same slide animation as Dropdown.
//   Search by name ("nigeria"), ISO letters ("ng") or code ("234" or "+234").

type CountryDropdownProps = {
  id: string;
  value: CountryCode;
  onChange: (iso: CountryCode) => void;
};

const CountryDropdown = ({ id, value, onChange }: CountryDropdownProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const firstRun = useRef(true);

  const listId = `${id}-list`;
  const selected = countries.find((c) => c.iso === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase() === q ||
        c.dial.slice(1).startsWith(q),
    );
  }, [query]);

  // Slide animation: plays forward to open and backward to close
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const tween = gsap.fromTo(
      panel,
      { height: 0, autoAlpha: 0, y: -8 },
      {
        height: "auto",
        autoAlpha: 1,
        y: 0,
        duration: reduceMotion ? 0 : 0.35,
        ease: "power3.out",
        paused: true,
      },
    );
    tweenRef.current = tween;

    return () => {
      tween.kill();
      tweenRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const tween = tweenRef.current;
    if (!tween) return;

    if (open) tween.timeScale(1).play();
    else tween.timeScale(1.4).reverse();
  }, [open]);

  // Focus the search box once the list is on screen
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => searchRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [open]);

  // Tapping anywhere outside closes the list
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Keeps the highlighted country visible when moving with the arrow keys
  useEffect(() => {
    if (!open || filtered.length === 0) return;
    const list = listRef.current;
    const item = list?.children[activeIndex] as HTMLElement | undefined;
    if (!list || !item) return;

    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = bottom - list.clientHeight;
    }
  }, [open, activeIndex, filtered.length]);

  const openList = () => {
    setQuery("");
    setActiveIndex(
      Math.max(
        countries.findIndex((c) => c.iso === value),
        0,
      ),
    );
    setOpen(true);
  };

  const closeList = () => setOpen(false);

  const choose = (country: Country) => {
    onChange(country.iso);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onTriggerKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      if (!open) openList();
    }
  };

  const onSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
        break;
      case "Enter": {
        // Stops Enter from submitting the sign up form
        e.preventDefault();
        const country = filtered[activeIndex];
        if (country) choose(country);
        break;
      }
      case "Escape":
        e.preventDefault();
        closeList();
        triggerRef.current?.focus();
        break;
      case "Tab":
        closeList();
        break;
    }
  };

  return (
    <div ref={rootRef} className="flex shrink-0 items-center">
      <button
        ref={triggerRef}
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Country code, ${selected?.name ?? ""} ${selected?.dial ?? ""}`}
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={onTriggerKeyDown}
        // Stops the Space key from also "clicking" the button when released
        onKeyUp={(e) => {
          if (e.key === " ") e.preventDefault();
        }}
        className="flex h-full cursor-pointer items-center gap-1.5 text-[14px] font-medium text-[#C6CCD3] outline-none focus-visible:underline"
      >
        <FlagIcon iso={value} />
        <span>{selected?.dial}</span>
        <GoChevronDown
          aria-hidden="true"
          className={`size-3 shrink-0 text-[#C6CCD3] transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Hidden until GSAP takes over, so it never flashes on screen */}
      <div
        ref={panelRef}
        className="invisible absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-[#E7F0F8] bg-white shadow-[0_8px_24px_#040C4214]"
      >
        <div className="border-b border-[#E7F0F8] p-1.5">
          <input
            ref={searchRef}
            type="text"
            autoComplete="off"
            placeholder="Search country or code"
            aria-label="Search countries"
            aria-controls={listId}
            aria-activedescendant={
              filtered[activeIndex]
                ? `${id}-option-${filtered[activeIndex].iso}`
                : undefined
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onSearchKeyDown}
            className="h-9 w-full min-w-0 rounded-lg border border-[#E7F0F8] bg-[#F8FAFC] px-3 text-[14px] font-medium text-[#121212] outline-none placeholder:text-[#C6CCD3] focus:border-[#1890FF]"
          />
        </div>

        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Countries"
          className="relative max-h-56 overflow-y-auto overscroll-contain p-1.5"
        >
          {filtered.map((country, index) => (
            <li
              key={country.iso}
              id={`${id}-option-${country.iso}`}
              role="option"
              aria-selected={country.iso === value}
              // Keeps the focus in the search box while a country is tapped
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(country)}
              className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium ${
                index === activeIndex ? "bg-[#F1F4F8]" : ""
              } ${country.iso === value ? "text-[#1890FF]" : "text-[#121212]"}`}
            >
              <FlagIcon iso={country.iso} />
              <span className="min-w-0 flex-1 truncate">{country.name}</span>
              <span className="shrink-0 text-[#73818C]">{country.dial}</span>
              {country.iso === value && (
                <GoCheck aria-hidden="true" className="size-4 shrink-0" />
              )}
            </li>
          ))}
        </ul>

        {filtered.length === 0 && (
          <p className="px-4 pb-4 text-center text-[14px] text-[#73818C]">
            No country found.
          </p>
        )}
      </div>
    </div>
  );
};

/* ========================================================================== */
/*                              VERIFY SCREEN                                 */
/* ========================================================================== */
// Shown after Continue, inside the same page and route. The user types the
// 6-digit code that was sent to their email. When Verify is clicked:
//   1) the code boxes fade out
//   2) a blue loading spinner shows while the backend checks the code
//   3) correct code: go to /dashboard
//      wrong code: the boxes come back with the error message

const CODE_LENGTH = 6;
// Matches the backend's resend cooldown (OTP_RESEND_COOLDOWN_SECONDS = 60)
const RESEND_SECONDS = 60;

// Must match STORAGE_KEY in the home page (MainHome), which remembers that
// Connect was clicked
const HOME_CONNECTED_KEY = "insightshub-connected";

type VerifyCodeProps = {
  email: string;
  onBack: () => void;
};

const VerifyCode = ({ email, onBack }: VerifyCodeProps) => {
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const navigate = useNavigate();

  const [verifying, setVerifying] = useState(false); // fading out or checking
  const [loading, setLoading] = useState(false); // spinner is showing
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const contentRef = useRef<HTMLDivElement>(null);
  const fadeTween = useRef<gsap.core.Tween | null>(null);
  const mounted = useRef(true);

  // Start with the first box focused
  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  // Countdown for the "Resend code" link
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  // Remember if the screen was left, so a late reply does nothing
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      fadeTween.current?.kill();
    };
  }, []);

  // While the loading screen is showing, the page behind can't scroll
  useEffect(() => {
    if (!loading) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [loading]);

  const complete = digits.every((d) => d !== "");

  // One digit typed fills that box. Several digits at once (a code suggested
  // by the keyboard or autofilled) are spread over the boxes from here on.
  const handleChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    setError("");

    if (cleaned.length > 1) {
      const chunk = cleaned.slice(0, CODE_LENGTH - index);

      setDigits((prev) => {
        const next = [...prev];
        chunk.split("").forEach((d, i) => {
          next[index + i] = d;
        });
        return next;
      });

      inputs.current[Math.min(index + chunk.length, CODE_LENGTH - 1)]?.focus();
      return;
    }

    const value = cleaned.slice(-1);

    setDigits((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });

    if (value && index < CODE_LENGTH - 1) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (
    index: number,
    e: ReactKeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      e.preventDefault();
      inputs.current[index + 1]?.focus();
    }
  };

  // Pasting a whole code fills every box at once
  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (verifying) return;

    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);
    if (!pasted) return;

    const next = Array(CODE_LENGTH).fill("");
    pasted.split("").forEach((d, i) => {
      next[i] = d;
    });
    setError("");
    setDigits(next);
    inputs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  };

  const handleResend = async () => {
    if (seconds > 0 || resending || verifying) return;

    setResending(true);
    setError("");
    setNotice("");

    try {
      await postAuth("resend-verification", resendBody(email));
      if (!mounted.current) return;

      setDigits(Array(CODE_LENGTH).fill(""));
      setSeconds(RESEND_SECONDS);
      setNotice("A new code has been sent to your email.");
      inputs.current[0]?.focus();
    } catch (err) {
      if (mounted.current) setError(getErrorMessage(err));
    } finally {
      if (mounted.current) setResending(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!complete || verifying) return;

    setVerifying(true);
    setError("");
    setNotice("");

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // 1) Fade the code boxes out
    await new Promise<void>((resolve) => {
      fadeTween.current = gsap.to(contentRef.current, {
        autoAlpha: 0,
        y: -8,
        duration: reduceMotion ? 0 : 0.35,
        ease: "power2.in",
        onComplete: () => resolve(),
      });
    });

    // 2) Show the spinner and ask the backend
    setLoading(true);

    try {
      const result = await postAuth(
        "verify-account",
        verifyBody(email, digits.join("")),
      );
      if (!mounted.current) return;

      const token =
        result.token ??
        result.accessToken ??
        result.data?.token ??
        result.data?.accessToken;

      try {
        if (token) window.localStorage.setItem(TOKEN_KEY, token);
        // A new account has not clicked Connect yet, so the dashboard opens
        // in its empty, not-connected state
        window.localStorage.removeItem(HOME_CONNECTED_KEY);
      } catch {
        // storage blocked: carry on
      }

      // 3) Success
      navigate("/dashboard");
      window.scrollTo(0, 0);
    } catch (err) {
      if (!mounted.current) return;

      // 3) Failed: bring the boxes back and show why
      gsap.set(contentRef.current, { clearProps: "all" });
      setLoading(false);
      setVerifying(false);
      setError(getErrorMessage(err));
      inputs.current[0]?.focus();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="mb-6 flex cursor-pointer items-center gap-1.5 text-[14px] font-medium text-[#121212]"
      >
        <IoArrowBackOutline aria-hidden="true" className="size-5" />
        Back
      </button>

      <div className="flex flex-col items-center text-center">
        <Link to="/" className="flex items-center gap-1.5">
          <img src={logo} alt="" className="h-7.5 w-[30.2px]" />
          <span className="text-[24px] font-semibold text-[#1890FF]">
            InsightsHub
          </span>
        </Link>

        <h2 className="mt-3 text-[16px] font-semibold leading-6 text-[#121212]">
          Verify your email
        </h2>
        <p className="mt-1.5 text-[14px] font-normal leading-5 text-[#73818C]">
          We sent a {CODE_LENGTH}-digit code to{" "}
          <span className="break-all font-medium text-[#121212]">{email}</span>
        </p>
      </div>

      {/* The code boxes, Verify button and resend line fade out together */}
      <div ref={contentRef} aria-hidden={verifying || undefined}>
        <form onSubmit={handleVerify} className="mt-6">
          <div
            className={`grid grid-cols-6 gap-2 ${
              verifying ? "pointer-events-none" : ""
            }`}
            aria-label="Verification code"
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                value={digit}
                readOnly={verifying}
                aria-label={`Digit ${index + 1}`}
                aria-invalid={error ? true : undefined}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                onFocus={(e) => e.target.select()}
                className="h-12 w-full min-w-0 rounded-xl border border-[#E7F0F8] bg-[#F8FAFC] text-center text-[18px] font-semibold text-[#121212] outline-none focus:border-[#1890FF]"
              />
            ))}
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 text-center text-[12px] leading-5 text-[#E74C3C]"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="mt-3 text-center text-[12px] leading-5 text-[#237A3B]"
            >
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={!complete || verifying}
            className="mt-6 flex h-8 w-full cursor-pointer items-center justify-center rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Verify
          </button>
        </form>

        <p className="mt-6 text-center text-[12px] font-normal leading-5 text-[#73818C]">
          Didn't get the code?{" "}
          {seconds > 0 ? (
            <span className="text-[14px] text-[#73818C]">
              Resend in {seconds}s
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={verifying || resending}
              className="cursor-pointer text-[14px] font-normal text-[#1890FF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending ? "Sending..." : "Resend code"}
            </button>
          )}
        </p>
      </div>

      {/* The loading screen: a white layer with a blue spinner */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white"
        >
          <span
            aria-hidden="true"
            className="size-10 animate-spin rounded-full border-4 border-[#1890FF]/20 border-t-[#1890FF] motion-reduce:animate-[spin_2s_linear_infinite]"
          />
          <span className="sr-only">Verifying your email, please wait</span>
        </div>
      )}
    </>
  );
};

/* ========================================================================== */
/*                                  SIGN UP                                   */
/* ========================================================================== */

type Step = "form" | "verify";

// After a refresh, history state still says which screen was open and the
// email the code was sent to. The password is never stored.
const getInitialVerifyEmail = (): string => {
  const state = window.history.state;
  return state?.signUpStep === "verify" && typeof state.email === "string"
    ? state.email
    : "";
};

const SignUp = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<CountryCode>("NG");
  const [business, setBusiness] = useState("");
  const [tag, setTag] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const mounted = useRef(true);

  // Which screen is showing. The route stays the same for both.
  const [verifyEmail, setVerifyEmail] = useState<string>(getInitialVerifyEmail);
  const [step, setStep] = useState<Step>(() =>
    getInitialVerifyEmail() ? "verify" : "form",
  );

  // The dial code of the chosen country, e.g. "+234"
  const dialCode = countries.find((c) => c.iso === country)?.dial ?? "";

  // ---- Continue is only clickable when the whole form is filled in ----
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordValid = passwordRules.every((rule) => rule.test(password));
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  // What is still missing. Phone is optional, so it is never on this list.
  const missing: string[] = [];
  if (!firstName.trim()) missing.push("First name");
  if (!lastName.trim()) missing.push("Last name");
  if (!emailValid) missing.push("a valid email");
  if (!business) missing.push("Business type");
  if (!tag) missing.push("Tags");
  if (!passwordValid) missing.push("a password that meets every rule");
  if (!passwordsMatch) missing.push("a matching confirm password");

  const isValid = missing.length === 0;

  // Only show the "still missing" line once the person has started filling in
  const started =
    firstName !== "" ||
    lastName !== "" ||
    email !== "" ||
    business !== "" ||
    tag !== "" ||
    password !== "" ||
    confirmPassword !== "";

  const openVerify = (address: string) => {
    // Pass the current URL so the route stays the same, and keep the router's own state
    window.history.pushState(
      { ...(window.history.state ?? {}), signUpStep: "verify", email: address },
      "",
      window.location.href,
    );
    setVerifyEmail(address);
    setStep("verify");
    window.scrollTo(0, 0);
  };

  const backToForm = () => {
    if (window.history.state?.signUpStep === "verify") {
      window.history.back(); // the popstate listener below updates the screen
    } else {
      setStep("form"); // page was refreshed directly on the verify screen
    }
  };

  // Keep in sync with the browser/phone back and forward buttons
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (e.state?.signUpStep === "verify" && e.state?.email) {
        setVerifyEmail(e.state.email);
        setStep("verify");
      } else {
        setStep("form");
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Remember if the page was left while registering
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) return;

    // Full phone number, e.g. "+2349012345678": only digits are kept and a
    // leading 0 is dropped
    const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
    const fullPhone = digits ? `${dialCode}${digits}` : "";
    const address = email.trim();

    setSubmitting(true);
    setFormError("");

    try {
      await postAuth(
        "register",
        registerBody({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: address,
          phone: fullPhone,
          country,
          business,
          tag,
          password,
          confirmPassword,
        }),
      );

      // Remember the name and email so the Sidebar and More card can show them
      saveUser({
        name: `${firstName.trim()} ${lastName.trim()}`,
        email: address,
      });

      if (mounted.current) openVerify(address);
    } catch (err) {
      if (mounted.current) setFormError(getErrorMessage(err));
    } finally {
      if (mounted.current) setSubmitting(false);
    }
  };

  return (
    // Desktop (1280px and up): two columns. Below that: one centred column.
    <div className="geist min-h-dvh w-full overflow-x-hidden bg-white xl:grid xl:grid-cols-[minmax(0,735fr)_minmax(0,705fr)]">
      {/* Hides the app footer on the verify screen only. It exists only while
          step is "verify", so the footer comes back on the form. */}
      {step === "verify" && <style>{HIDE_FOOTER_CSS}</style>}

      {/* ------------------------- Left panel (desktop only) ------------------------- */}
      <aside className="relative hidden flex-col overflow-hidden bg-[#FAFBFC] xl:flex">
        {/* Dotted background at the top, fading downward */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[300px] bg-[radial-gradient(circle,#D9DFE8_1.2px,transparent_1.4px)] [background-size:17px_17px] [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
        />

        {squares.map((square, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="absolute rounded-[2px]"
            style={{
              left: square.left,
              top: square.top,
              width: square.size,
              height: square.size,
              backgroundColor: square.color,
            }}
          />
        ))}

        {/* Chart card, with the Total Revenue card overlapping its bottom-left */}
        <div className="relative mt-[265px] px-6">
          <div className="relative mx-auto w-full max-w-[800px]">
            <div className="h-[350px] overflow-hidden rounded-2xl border border-[#E7F0F8] bg-white shadow-[0_4px_16px_#040C4214]">
              <svg
                viewBox="0 0 800 350"
                preserveAspectRatio="xMinYMid slice"
                className="block h-full w-full"
                role="img"
                aria-label="Performance trends chart"
              >
                <defs>
                  <linearGradient
                    id="signupTrendFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#121212" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#121212" stopOpacity="0" />
                  </linearGradient>
                </defs>

                <text
                  x="16"
                  y="31"
                  fontSize="14"
                  fontWeight="500"
                  fill="#121212"
                >
                  Performance Trends
                </text>

                <g fontSize="13" fill="#73818C">
                  <text x="16" y="87">
                    90K
                  </text>
                  <text x="16" y="148">
                    80K
                  </text>
                  <text x="16" y="209">
                    70K
                  </text>
                  <text x="16" y="269">
                    60k
                  </text>
                  <text x="91" y="309">
                    Mon
                  </text>
                  <text x="197" y="309">
                    Tues
                  </text>
                  <text x="311" y="309">
                    Wed
                  </text>
                  <text x="410" y="309">
                    Thurs
                  </text>
                  <text x="531" y="309">
                    Fri
                  </text>
                  <text x="638" y="309">
                    Sat
                  </text>
                  <text x="745" y="309">
                    Sun
                  </text>
                </g>

                {/* Soft fill under the dark line */}
                <path
                  d={`${toPath(darkLine)} L773 275 L52 275 Z`}
                  fill="url(#signupTrendFill)"
                />

                {/* Dashed blue line */}
                <path
                  d={toPath(dashedLine)}
                  fill="none"
                  stroke="#A9C1E0"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                  strokeLinejoin="round"
                />

                {/* Solid dark line */}
                <path
                  d={toPath(darkLine)}
                  fill="none"
                  stroke="#121212"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="absolute -bottom-15 left-0 z-10 h-25 w-[217.6px] rounded-2xl border border-[#E7F0F8] bg-white p-3 shadow-[0_4px_16px_#040C4214]">
              <div className="flex h-6 items-start justify-between">
                <h5 className="text-[14px] font-normal text-[#52647A]">
                  Total Revenue
                </h5>
                <img src={dollar} alt="" className="size-6" />
              </div>
              <p className="text-[20px] font-medium text-[#121212]">$124k</p>
              <div className="mt-1 flex items-center gap-1">
                <p className="text-[12px] text-[#73818C]">up 0% this month</p>
                <img src={c2} alt="" />
              </div>
            </div>
          </div>
        </div>

        {/* Quote, centred in the space between the chart and the logos.
            The top padding makes room for the Total Revenue card above it. */}
        <div className="relative my-auto px-6 pt-[60px] text-center">
          <p className="mx-auto max-w-[520px] text-[32px] font-medium leading-10 text-[#121212]">
            “Where insights begin, and better decisions follow.”
          </p>
        </div>

        {/* Trusted by */}
        <div className="relative px-6 pb-[54px]">
          <p className="text-[14px] font-medium leading-5 text-[#121212]">
            Trusted by leading teams
          </p>
          <ul className="mt-4.5 flex flex-wrap items-center gap-4">
            {trustedBy.map((name, index) => (
              <li
                key={index}
                className="flex items-center gap-2 text-[14px] font-normal text-[#121212]"
              >
                <FcGoogle size={16} aria-hidden="true" />
                {name}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* ------------------- Right side: the form or the verify screen ------------------- */}
      <main className="flex min-h-dvh flex-col justify-center px-4 py-13">
        <div className="mx-auto w-full max-w-[350px]">
          {step === "verify" ? (
            <VerifyCode email={verifyEmail} onBack={backToForm} />
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-col items-center">
                <Link to="/" className="flex items-center gap-1.5">
                  <img src={logo} alt="" className="h-7.5 w-[30.2px]" />
                  <span className="text-[24px] font-semibold text-[#1890FF]">
                    InsightsHub
                  </span>
                </Link>

                <h2 className="mt-3 text-[16px] font-semibold leading-6 text-[#121212]">
                  Create an Account
                </h2>
                <p className="mt-1.5 text-[14px] font-normal leading-5 text-[#73818C]">
                  Let's get you started into insightshub
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-4.5">
                <div className="flex flex-col gap-4.5">
                  {/* First name + last name */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex min-w-0 flex-col gap-2">
                      <label htmlFor="first-name" className={labelClass}>
                        First Name
                      </label>
                      <input
                        id="first-name"
                        type="text"
                        autoComplete="given-name"
                        placeholder="First Name"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                        className={fieldClass}
                      />
                    </div>

                    <div className="flex min-w-0 flex-col gap-2">
                      <label htmlFor="last-name" className={labelClass}>
                        Last Name
                      </label>
                      <input
                        id="last-name"
                        type="text"
                        autoComplete="family-name"
                        placeholder="Last Name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="email" className={labelClass}>
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter Email Address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className={fieldClass}
                    />
                  </div>

                  {/* Phone, with the country dropdown inside the box. Every
                      country shows its flag, and the list opens under the whole
                      box (it needs the `relative` below). */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="phone" className={labelClass}>
                      Phone Number{" "}
                      <span className="font-medium text-[#73818C]">
                        ( Optional )
                      </span>
                    </label>
                    <div className="relative flex h-11 w-full items-center rounded-xl border border-[#E7F0F8] bg-[#F8FAFC] px-4 focus-within:border-[#1890FF]">
                      <CountryDropdown
                        id="country-code"
                        value={country}
                        onChange={setCountry}
                      />

                      <input
                        id="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="ml-3 h-full min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[#121212] outline-none"
                      />
                    </div>
                  </div>

                  {/* Business type */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="business" className={labelClass}>
                      Business Type
                    </label>
                    <Dropdown
                      id="business"
                      value={business}
                      options={businessTypes}
                      placeholder="Choose your business"
                      onChange={setBusiness}
                    />
                  </div>

                  {/* Tags */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="tags" className={labelClass}>
                      Tags
                    </label>
                    <Dropdown
                      id="tags"
                      value={tag}
                      options={tagOptions}
                      placeholder="Choose your tags"
                      onChange={setTag}
                    />
                  </div>

                  {/* Password + live checklist */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="password" className={labelClass}>
                      Enter Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="New Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className={`${fieldClass} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer text-[#121212]"
                      >
                        {showPassword ? (
                          <BsEye size={16} />
                        ) : (
                          <BsEyeSlash size={16} />
                        )}
                      </button>
                    </div>

                    <ul aria-live="polite" className="flex flex-wrap gap-x-1.5">
                      {passwordRules.map((rule, index) => (
                        <li
                          key={rule.label}
                          className={`whitespace-nowrap text-[12px] leading-6 ${
                            rule.test(password)
                              ? "text-[#237A3B]"
                              : "text-[#73818C]"
                          }`}
                        >
                          {index > 0 && "• "}
                          {rule.label}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Confirm password */}
                  <div className="flex flex-col gap-2">
                    <label htmlFor="confirm-password" className={labelClass}>
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        id="confirm-password"
                        type={showConfirm ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Confirm Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        className={`${fieldClass} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((prev) => !prev)}
                        aria-label={
                          showConfirm ? "Hide password" : "Show password"
                        }
                        className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer text-[#121212]"
                      >
                        {showConfirm ? (
                          <BsEye size={16} />
                        ) : (
                          <BsEyeSlash size={16} />
                        )}
                      </button>
                    </div>

                    {confirmPassword.length > 0 && !passwordsMatch && (
                      <p
                        role="alert"
                        className="text-[12px] font-normal text-[#E74C3C]"
                      >
                        Passwords don't match.
                      </p>
                    )}
                  </div>
                </div>

                {/* Error from the register endpoint */}
                {formError && (
                  <p
                    role="alert"
                    className="mt-4 text-center text-[12px] leading-5 text-[#E74C3C]"
                  >
                    {formError}
                  </p>
                )}

                {/* Registers the account, then opens the verify screen */}
                <button
                  type="submit"
                  disabled={!isValid || submitting}
                  aria-describedby={
                    started && !isValid ? "continue-hint" : undefined
                  }
                  className="mt-4 flex h-8 w-full cursor-pointer items-center justify-center rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Creating account..." : "Continue"}
                </button>

                {/* For someone who pressed Back after the code was sent */}
                {verifyEmail !== "" && verifyEmail === email.trim() && (
                  <button
                    type="button"
                    onClick={() => openVerify(verifyEmail)}
                    className="mt-2 w-full cursor-pointer text-center text-[12px] text-[#1890FF]"
                  >
                    Already have a code? Enter it
                  </button>
                )}

                {/* Tells the person exactly what is still missing */}
                {started && !isValid && (
                  <p
                    id="continue-hint"
                    className="mt-2 text-center text-[12px] font-normal leading-5 text-[#73818C]"
                  >
                    To continue, add: {missing.join(", ")}.
                  </p>
                )}
              </form>

              {/* Divider */}
              <div className="mt-4 flex items-center gap-4">
                <span aria-hidden="true" className="h-px flex-1 bg-[#E7F0F8]" />
                <span className="text-[12px] font-normal leading-5 text-[#73818C]">
                  or continue with
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-[#E7F0F8]" />
              </div>

              {/* Social buttons */}
              <div className="mt-4 flex flex-col gap-4">
                <button type="button" className={socialClass}>
                  <FcGoogle size={16} aria-hidden="true" />
                  Continue with Google
                </button>
                <button type="button" className={socialClass}>
                  <FaApple size={16} aria-hidden="true" />
                  Continue with Apple
                </button>
              </div>

              <p className="mt-6 text-center text-[12px] font-normal leading-5 text-[#73818C]">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="text-[14px] font-normal text-[#1890FF]"
                >
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default SignUp;
