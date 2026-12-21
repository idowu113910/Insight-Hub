import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import { BsEye } from "react-icons/bs";
import {
  PiArrowLeftLight,
  PiCheckCircle,
  PiEyeClosed,
  PiX,
} from "react-icons/pi";
import logo from "../assets/logo.svg";
import dollar from "../assets/dollar sign.svg";
import c2 from "../assets/chart 2.svg";
import { AUTH_URL, getMe } from "../parts/authApi";
import { saveUser } from "../layout/UserState";

/* ------------------------------- Login API ------------------------------- */

// The backend address comes from VITE_API_URL (see parts/authApi.ts)
const LOGIN_URL = `${AUTH_URL}/login`;

// A sleeping server can take a while to answer the first request
const REQUEST_TIMEOUT_MS = 60_000;

// Must match TOKEN_KEY in SignUp.tsx
const TOKEN_KEY = "insightshub-token";

type LoginResponse = {
  success?: boolean;
  message?: string;
  error?: string;
  errors?: (string | { message?: string; msg?: string })[];
  token?: string;
  accessToken?: string;
  data?: { token?: string; accessToken?: string };
  // The signed in user, as the backend sends it after a successful login
  user?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
};

const loginUser = async (
  email: string,
  password: string,
): Promise<LoginResponse> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(LOGIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: controller.signal,
      // Lets the browser keep the login cookie the backend sends back. Without
      // this the cookie is thrown away and the dashboard sends you back here.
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

  const data = ((await response.json().catch(() => null)) ??
    {}) as LoginResponse;

  if (!response.ok || data.success === false) {
    const first = Array.isArray(data.errors) ? data.errors[0] : undefined;
    const detail =
      typeof first === "string" ? first : (first?.message ?? first?.msg);

    throw new Error(
      detail ||
        data.message ||
        data.error ||
        `Sign in failed (${response.status}). Please try again.`,
    );
  }

  return data;
};

const postReset = async (endpoint: string, body: object) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(`${AUTH_URL}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
      credentials: "include",
    });
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  } finally {
    clearTimeout(timer);
  }

  const data = ((await response.json().catch(() => null)) ??
    {}) as LoginResponse & { resetToken?: string };

  if (!response.ok || data.success === false) {
    const first = data.errors?.[0];
    const detail = typeof first === "string" ? first : first?.message;
    throw new Error(
      detail || data.message || "Request failed. Please try again.",
    );
  }

  return data;
};

const requestResetCode = (email: string) =>
  postReset("forgot-password", { email });

// The password checklist: add, remove or edit rules here and the list follows
const passwordRules = [
  { label: "8 characters", test: (p: string) => p.length >= 8 },
  { label: "Uppercase", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Lowercase", test: (p: string) => /[a-z]/.test(p) },
  { label: "Number", test: (p: string) => /\d/.test(p) },
  { label: "Special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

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
  "h-11 w-full min-w-0 rounded-xl border border-[#E7F0F8] bg-[#F8FAFC] px-4 text-[16px] pointer-fine:text-[14px] font-medium text-[#121212] outline-none placeholder:text-[#C6CCD3] focus:border-[#1890FF]";

// All four screens live on this one page and route
type View = "signin" | "forgot" | "sent" | "newpassword";

// How many steps each screen is from Sign In
const stepsFromSignIn: Record<View, number> = {
  signin: 0,
  forgot: 1,
  sent: 2,
  newpassword: 3,
};

// After a refresh, history state still says which screen was open
const getInitialView = (): View => {
  const saved = window.history.state?.signInView;
  return saved in stepsFromSignIn ? (saved as View) : "signin";
};

// The email the reset code was sent to (the password is never stored)
const getSavedEmail = (): string => window.history.state?.resetEmail ?? "";

// Number of digits in the reset code
const CODE_LENGTH = 6;

// How long to wait before another code can be requested
const RESEND_SECONDS = 60;

// How long the success message stays on screen, in milliseconds
const TOAST_TIME = 6000;

// Hides most of the address, e.g. "jo****@gmail.com"
const maskEmail = (address: string) => {
  const [name, domain] = address.split("@");
  if (!domain) return address;
  return `${name.slice(0, name.length > 2 ? 2 : 1)}****@${domain}`;
};

const SignIn = () => {
  const [email, setEmail] = useState(getSavedEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [view, setView] = useState<View>(getInitialView);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [resetToken, setResetToken] = useState("");
  const [checkedCode, setCheckedCode] = useState("");

  // Sign in request
  const navigate = useNavigate();
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const mounted = useRef(true);

  // Remember if the page was left, so a late reply does nothing
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Counts down one second at a time while the code screen is open
  useEffect(() => {
    if (view !== "sent" || seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [view, seconds]);

  // Put the cursor in the code box when that screen opens
  useEffect(() => {
    if (view === "sent") codeRef.current?.focus();
  }, [view]);

  // New password screen
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [sending, setSending] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetNotice, setResetNotice] = useState("");

  const passwordValid = passwordRules.every((rule) => rule.test(newPassword));
  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;
  const canSave = passwordValid && passwordsMatch;

  // "Password Updated Successfully" message
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (!showToast) return;
    const timer = setTimeout(() => setShowToast(false), TOAST_TIME);
    return () => clearTimeout(timer);
  }, [showToast]);

  const handleNewPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSave || sending) return;
    // The token is lost on refresh, so go back for a new code
    if (!resetToken) return window.history.back();

    setSending(true);
    setResetError("");
    try {
      await postReset("reset-password", {
        resetToken,
        password: newPassword,
        confirmPassword,
      });
      if (!mounted.current) return;
      setShowToast(true);
      setResetToken("");
      setCheckedCode("");
      setPassword("");
      setCode("");
      setNewPassword("");
      setConfirmPassword("");
      backToSignIn();
    } catch (err) {
      if (mounted.current) setResetError((err as Error).message);
    } finally {
      if (mounted.current) setSending(false);
    }
  };

  const requestNewCode = async () => {
    if (seconds > 0 || sending) return;
    setSending(true);
    setResetError("");
    setResetNotice("");

    try {
      await requestResetCode(email.trim());
      if (!mounted.current) return;
      setSeconds(RESEND_SECONDS);
      setCode("");
      setCodeError(false);
      setResetNotice("A new code has been sent to your email.");
      codeRef.current?.focus();
    } catch (err) {
      if (mounted.current) setResetError((err as Error).message);
    } finally {
      if (mounted.current) setSending(false);
    }
  };

  // The three password reset screens share the same desktop position
  const isReset = view !== "signin";

  const openView = (next: View, extra: Record<string, string> = {}) => {
    // Same URL, so the route stays the same and the back button still works
    window.history.pushState(
      { ...(window.history.state ?? {}), ...extra, signInView: next },
      "",
      window.location.href,
    );
    setView(next);
    window.scrollTo(0, 0);
  };

  const openForgot = () => {
    setResetError("");
    setResetNotice("");
    openView("forgot");
  };

  const backToSignIn = () => {
    // Go back as many steps as it took to get here
    const steps = stepsFromSignIn[getInitialView()];

    if (steps) {
      window.history.go(-steps); // the popstate listener below updates the screen
    } else {
      setView("signin");
    }
  };

  // Keep in sync with the browser/phone back and forward buttons
  useEffect(() => {
    const onPopState = () => setView(getInitialView());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const address = email.trim();
    setSending(true);
    setResetError("");
    setResetNotice("");

    try {
      await requestResetCode(address);
      // Do nothing if the user left this screen while waiting
      if (!mounted.current || window.history.state?.signInView !== "forgot")
        return;
      setCode("");
      setCodeError(false);
      setSeconds(RESEND_SECONDS);
      openView("sent", { resetEmail: address });
    } catch (err) {
      if (mounted.current) setResetError((err as Error).message);
    } finally {
      if (mounted.current) setSending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    // The browser has already checked that both fields are filled in
    e.preventDefault();
    if (signingIn) return;

    setSigningIn(true);
    setLoginError("");
    setShowToast(false);

    try {
      const result = await loginUser(email.trim(), password);
      if (!mounted.current) return;

      const token =
        result.token ??
        result.accessToken ??
        result.data?.token ??
        result.data?.accessToken;

      try {
        // Remove any old token first, so it is never reused
        window.localStorage.removeItem(TOKEN_KEY);
        if (token) window.localStorage.setItem(TOKEN_KEY, token);
      } catch {
        // storage blocked: carry on
      }

      // Save the name and email of the account that just signed in, so the
      // Sidebar and the More page show the name used at sign up. This also
      // replaces the details of anyone who used this browser before.
      let name =
        `${result.user?.firstName ?? ""} ${result.user?.lastName ?? ""}`.trim();
      let accountEmail = result.user?.email;

      // The login reply had no name: ask the backend who just signed in. The
      // login cookie is already set, so this works.
      if (!name) {
        const me = await getMe();
        if (!mounted.current) return;
        if (me) {
          name = `${me.firstName ?? ""} ${me.lastName ?? ""}`.trim();
          accountEmail = me.email;
        }
      }

      // Only save when there is a name, so an empty one never replaces a
      // saved one
      if (name) {
        saveUser({ name, email: accountEmail || email.trim() });
      }

      navigate("/dashboard");
      window.scrollTo(0, 0);
    } catch (err) {
      if (!mounted.current) return;
      setLoginError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      if (mounted.current) setSigningIn(false);
    }
  };

  const handleProceed = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (code.length < CODE_LENGTH) {
      setCodeError(true);
      codeRef.current?.focus();
      return;
    }
    setResetError("");
    setResetNotice("");

    // A code only works once, so don't check it twice
    const key = `${email.trim()}:${code}`;
    if (checkedCode === key) return openView("newpassword");

    setSending(true);
    try {
      const data = await postReset("verify-reset-code", {
        email: email.trim(),
        code,
      });
      if (!mounted.current || window.history.state?.signInView !== "sent")
        return;
      setResetToken(data.resetToken ?? "");
      setCheckedCode(key);
      setNewPassword("");
      setConfirmPassword("");
      openView("newpassword");
    } catch (err) {
      if (mounted.current) setResetError((err as Error).message);
    } finally {
      if (mounted.current) setSending(false);
    }
  };

  return (
    // Desktop (1280px and up): two columns. Below that: one centred column.
    <div className="geist min-h-dvh w-full overflow-x-hidden bg-white xl:grid xl:grid-cols-[minmax(0,735fr)_minmax(0,705fr)]">
      {/* ------------------------------ Success toast ------------------------------ */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center xl:justify-end"
      >
        {showToast && (
          <div className="pointer-events-auto flex w-full max-w-[380px] items-start gap-3 rounded-2xl border border-[#E7F0F8] bg-white p-4 shadow-[0_8px_24px_#040C4229] transition-all duration-300 starting:-translate-y-3 starting:opacity-0">
            <PiCheckCircle
              size={18}
              aria-hidden="true"
              className="mt-px shrink-0 text-[#121212]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium leading-5 text-[#121212]">
                Password Updated Successfully
              </p>
              <p className="mt-1 text-[14px] font-normal leading-5 text-[#73818C]">
                Please close this modal and sign back in to continue where you
                left off.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowToast(false)}
              aria-label="Close message"
              className="shrink-0 cursor-pointer text-[#73818C] hover:text-[#121212]"
            >
              <PiX size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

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
                    id="signinTrendFill"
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
                  fill="url(#signinTrendFill)"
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

      {/* ------------------ Right side: sign in or forgot password ------------------ */}
      {/* On desktop the two flexible spacers place the form a little above
          the middle, as in the design */}
      <main
        className={`flex min-h-dvh flex-col justify-start px-3 pt-15 pb-13 md:justify-center md:px-4 md:pt-13 xl:justify-start ${
          isReset
            ? "xl:before:flex-[178_1_0%] xl:after:flex-[457_1_0%]"
            : "xl:before:flex-[213_1_0%] xl:after:flex-[460_1_0%]"
        }`}
      >
        <div className="mx-auto w-full max-w-[350px]">
          {/* Header */}
          <Link to="/" className="flex items-center justify-center gap-1.5">
            <img src={logo} alt="" className="h-7.5 w-[30.2px]" />
            <span className="text-[24px] font-semibold text-[#1890FF]">
              InsightsHub
            </span>
          </Link>

          {view === "newpassword" ? (
            <>
              <h1 className="mt-4.5 text-[16px] font-semibold leading-6 text-[#121212] md:mt-8">
                Create a New Password
              </h1>
              <p className="mt-1 text-[14px] font-normal leading-5 text-[#73818C]">
                Enter your new password and confirm it
              </p>

              <form onSubmit={handleNewPassword} className="mt-4.5">
                <div className="flex flex-col gap-4.5">
                  <div className="flex flex-col gap-2.5">
                    <label htmlFor="new-password" className={labelClass}>
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        id="new-password"
                        type={showNew ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="New Password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        className={`${fieldClass} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNew((prev) => !prev)}
                        aria-label={showNew ? "Hide password" : "Show password"}
                        className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer text-[#121212]"
                      >
                        {showNew ? (
                          <BsEye size={16} />
                        ) : (
                          <PiEyeClosed size={16} />
                        )}
                      </button>
                    </div>

                    <ul aria-live="polite" className="flex flex-wrap gap-x-1.5">
                      {passwordRules.map((rule, index) => (
                        <li
                          key={rule.label}
                          className={`whitespace-nowrap text-[12px] leading-6 ${
                            rule.test(newPassword)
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

                  <div className="flex flex-col gap-2.5">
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
                          <PiEyeClosed size={16} />
                        )}
                      </button>
                    </div>

                    {confirmPassword.length > 0 && !passwordsMatch && (
                      <p role="alert" className="text-[12px] text-[#E74C3C]">
                        Passwords don’t match.
                      </p>
                    )}
                  </div>
                </div>

                {resetError && (
                  <p
                    role="alert"
                    className="mt-3 text-center text-[12px] text-[#E74C3C]"
                  >
                    {resetError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!canSave || sending}
                  className="mt-4 flex h-8 w-full cursor-pointer items-center justify-center rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white hover:bg-[#096DD9] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Save New Password
                </button>
              </form>

              <button
                type="button"
                onClick={() => window.history.back()}
                aria-label="Back to the code screen"
                className="mt-8 flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#E7F0F8] bg-white text-[#121212] hover:bg-[#F8FAFC]"
              >
                <PiArrowLeftLight size={20} aria-hidden="true" />
              </button>
            </>
          ) : view === "sent" ? (
            <>
              <h1 className="mt-4.5 text-[16px] font-semibold leading-6 text-[#121212] md:mt-8">
                We sent you a Code
              </h1>
              <p className="mt-1 text-[14px] font-normal leading-[22px] text-[#73818C]">
                Enter the verification code sent to:{" "}
                <span className="inline-block max-w-full align-top font-medium break-all text-[#121212]">
                  {maskEmail(email.trim())}
                </span>{" "}
                to continue
              </p>

              <form onSubmit={handleProceed} noValidate className="mt-6">
                {/* One invisible input lies over the dashes, so typing, pasting
                    and deleting work as usual */}
                <div
                  className={`relative flex h-18 items-center justify-center gap-4 rounded-xl border focus-within:border-[#1890FF] ${
                    codeError ? "border-[#E74C3C]" : "border-[#E7F0F8]"
                  }`}
                >
                  {Array.from({ length: CODE_LENGTH }, (_, index) => (
                    <span
                      key={index}
                      aria-hidden="true"
                      className="flex h-8 w-[35.2px] items-center justify-center text-[20px] font-semibold text-[#121212]"
                    >
                      {code[index] ?? (
                        <span className="h-1 w-full rounded-full bg-[#E7F0F8]" />
                      )}
                    </span>
                  ))}
                  <input
                    ref={codeRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    aria-label={`${CODE_LENGTH}-digit verification code`}
                    aria-invalid={codeError || undefined}
                    value={code}
                    onChange={(e) => {
                      setCode(
                        e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH),
                      );
                      setCodeError(false);
                    }}
                    className="absolute inset-0 h-full w-full cursor-text text-[16px] opacity-0"
                  />
                </div>

                {codeError && (
                  <p role="alert" className="mt-1 text-[12px] text-[#E74C3C]">
                    Enter all {CODE_LENGTH} digits of the code.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="mt-6 flex h-8 w-full cursor-pointer items-center justify-center rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white hover:bg-[#096DD9]"
                >
                  Proceed
                </button>
              </form>

              {(resetError || resetNotice) && (
                <p
                  role="status"
                  className={`mt-3 text-center text-[12px] ${resetError ? "text-[#E74C3C]" : "text-[#237A3B]"}`}
                >
                  {resetError || resetNotice}
                </p>
              )}

              <p className="mt-4.5 text-center text-[12px] font-normal leading-5 text-[#73818C]">
                Didn’t get the code?{" "}
                {seconds > 0 ? (
                  <span className="font-medium tabular-nums">
                    Request a new code in {seconds}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={requestNewCode}
                    disabled={sending}
                    className="cursor-pointer font-medium text-[#1890FF] hover:underline disabled:opacity-50"
                  >
                    {sending ? "Sending..." : "Request a new code"}
                  </button>
                )}
              </p>

              <button
                type="button"
                onClick={() => window.history.back()}
                aria-label="Back to forgot password"
                className="mt-8 flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#E7F0F8] bg-white text-[#121212] hover:bg-[#F8FAFC]"
              >
                <PiArrowLeftLight size={20} aria-hidden="true" />
              </button>
            </>
          ) : isReset ? (
            <>
              <h1 className="mt-4.5 text-[16px] font-medium leading-6 text-[#121212] md:mt-8">
                Forgot Password?
              </h1>
              <p className="mt-1 text-[14px] font-normal leading-5 text-[#73818C]">
                Enter your email address to get a password reset code
              </p>

              <form onSubmit={handleReset} className="mt-4.5">
                <div className="flex flex-col gap-2.5">
                  <label htmlFor="reset-email" className={labelClass}>
                    Email Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={fieldClass}
                  />
                </div>

                {resetError && (
                  <p
                    role="alert"
                    className="mt-3 text-center text-[12px] text-[#E74C3C]"
                  >
                    {resetError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="mt-4 flex h-8 w-full cursor-pointer items-center justify-center rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white hover:bg-[#096DD9] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? "Sending code..." : "Reset Password"}
                </button>
              </form>

              <p className="mt-8 text-center text-[12px] font-normal leading-5 text-[#73818C]">
                Remember your password?{" "}
                <button
                  type="button"
                  onClick={backToSignIn}
                  className="cursor-pointer font-medium text-[#1890FF]"
                >
                  Sign in your account
                </button>
              </p>

              <button
                type="button"
                onClick={backToSignIn}
                aria-label="Back to sign in"
                className="mt-8 flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#E7F0F8] bg-white text-[#121212] hover:bg-[#F8FAFC]"
              >
                <PiArrowLeftLight size={20} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <h1 className="mt-4.5 md:mt-8 text-[16px] font-medium leading-6 text-[#121212]">
                Sign In on InsightsHub
              </h1>

              <form onSubmit={handleSubmit} className="mt-5">
                <div className="flex flex-col gap-4.5">
                  {/* Email */}
                  <div className="flex flex-col gap-2.5">
                    <label htmlFor="email" className={labelClass}>
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter Email Address"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setLoginError("");
                      }}
                      required
                      className={fieldClass}
                    />
                  </div>

                  {/* Password + live checklist */}
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between gap-3">
                      <label htmlFor="password" className={labelClass}>
                        Enter Password
                      </label>
                      <button
                        type="button"
                        onClick={openForgot}
                        className="cursor-pointer text-[12px] font-normal leading-5 text-[#1890FF] hover:underline"
                      >
                        Forgot Password
                      </button>
                    </div>

                    <div className="relative mt-2.5">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter Password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setLoginError("");
                        }}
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
                          <PiEyeClosed size={16} />
                        )}
                      </button>
                    </div>

                    <ul
                      aria-live="polite"
                      className="mt-2 flex flex-wrap gap-x-1.5"
                    >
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
                </div>

                {/* Error from the login endpoint */}
                {loginError && (
                  <p
                    role="alert"
                    className="mt-3 text-center text-[12px] leading-5 text-[#E74C3C]"
                  >
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={signingIn}
                  className="mt-3.5 flex h-8 w-full cursor-pointer items-center justify-center rounded-lg border border-[#0050B3] bg-[#1890FF] px-4 py-1.25 text-[14px] font-normal text-white hover:bg-[#096DD9] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {signingIn ? "Signing in..." : "Sign In"}
                </button>
              </form>

              {/* Links under the button */}
              <div className="mt-8 flex items-center justify-between gap-3 text-[12px] leading-[22px] text-[#73818C]">
                <p className="shrink-0 whitespace-nowrap max-[359px]:whitespace-normal">
                  New to InsightsHub?{" "}
                  <Link
                    to="/signup"
                    className="font-medium whitespace-nowrap text-[#1890FF]"
                  >
                    Sign Up
                  </Link>
                </p>
                <p className="max-w-[175px] text-right">
                  Can’t access email?{" "}
                  {/* TODO: switch to phone number sign in */}
                  <span
                    role="button"
                    tabIndex={0}
                    className="cursor-pointer font-medium text-[#1890FF]"
                  >
                    Use phone number
                  </span>{" "}
                  instead
                </p>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default SignIn;
