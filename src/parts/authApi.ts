/* ========================================================================== */
/*                       AUTH API: who is signed in, sign out                 */
/* ========================================================================== */
// Both calls rely on the login cookie the backend sets, so every request
// uses `credentials: "include"`. Without it the browser does not send the
// cookie and the backend answers 401.

// Used when VITE_API_URL is not set, e.g. it was not added on the hosting
// site. Same address as SignUp.tsx and SignIn.tsx use.
const DEFAULT_API_URL = "https://insighthub-backend-8f6u.onrender.com";

// Reads VITE_API_URL and repairs the usual mistakes: quotes, a missing
// "https://", a slash or "/api/auth" at the end, or localhost on the live site.
// This is the same logic as getApiBaseUrl in SignUp.tsx, so all three files
// always talk to the same server.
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

export const AUTH_URL = `${getApiBaseUrl()}/api/auth`;

// A sleeping server can take a while to answer the first request
const REQUEST_TIMEOUT_MS = 60_000;

// Must match TOKEN_KEY in SignUp.tsx and SignIn.tsx
const TOKEN_KEY = "insightshub-token";

export type AuthUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  businessType?: string;
  tags?: string[];
  isVerified?: boolean;
};

// The ways the backend might wrap the user in its /me answer
type MeResponse = {
  user?: AuthUser;
  data?: AuthUser & { user?: AuthUser };
};

// Asks the backend who is signed in right now.
//   signed in:                       returns the user
//   not signed in / session expired: returns null (the backend answered 401)
//   server unreachable:              returns null as well
export const getMe = async (): Promise<AuthUser | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${AUTH_URL}/me`, {
      method: "GET",
      credentials: "include",
      signal: controller.signal,
    });

    if (!response.ok) return null;

    const data = (await response.json().catch(() => null)) as MeResponse | null;

    // The user can come back as `user`, as `data.user`, or as `data` itself
    const user = data?.user ?? data?.data?.user ?? data?.data;

    return user && user.email ? user : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

// Signs out on the backend (clears the cookie). It never throws: even if the
// request fails, the caller should still clear the saved details on this
// device and go to the login page.
export const logoutUser = async (): Promise<void> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    await fetch(`${AUTH_URL}/logout`, {
      method: "POST",
      credentials: "include",
      signal: controller.signal,
    });
  } catch {
    // carry on: the device is still signed out below
  } finally {
    clearTimeout(timer);
  }

  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage blocked: carry on
  }
};
