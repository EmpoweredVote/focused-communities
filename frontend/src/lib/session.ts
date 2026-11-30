import {
  ACCOUNTS_API_ORIGIN,
  createAccessTokenHolder,
  purgeStoredTokens,
  signOutSession,
  takeHashToken,
} from '@empoweredvote/ev-ui/session';

/**
 * ⚠ THE ACCESS TOKEN IS KEPT IN MEMORY ONLY (security audit F6-04).
 *
 * It used to live in localStorage as `ev_token`, where any script on the page
 * could copy it. The accounts API keeps the session in an httpOnly cookie that
 * no script can read, and `GET <accounts API>/api/auth/session` trades it for a
 * fresh token. So this page asks the cookie on load, on a 401, and when the tab
 * comes back while signed out — and stores nothing.
 *
 * Every read of the token goes through `session` below. Never read or write
 * `ev_token` in storage again; `initSession()` deletes what older builds left.
 *
 * Local dev: `/accounts-api` in vite.config.ts proxies the live accounts API's
 * `/api` and stores its sign-in cookie for localhost, and "Sign in" opens the
 * local copy of the sign-in page (`/dev-sign-in`, src/main.tsx). No setup.
 * (`/api` is taken in dev: it is this app's own API, the engine's `/fc/api`.)
 */
export const LEGACY_TOKEN_KEYS = ['ev_token'];

/** The dev server's proxy for the accounts API's `/api` (vite.config.ts). */
export const ACCOUNTS_DEV_PREFIX = '/accounts-api';

/**
 * Where the accounts API's `/api` routes live: the dev proxy locally, the live
 * API (or VITE_ACCOUNTS_API_URL) in a build.
 */
export const ACCOUNTS_API_BASE = import.meta.env.DEV
  ? ACCOUNTS_DEV_PREFIX
  : `${String(import.meta.env.VITE_ACCOUNTS_API_URL ?? ACCOUNTS_API_ORIGIN).replace(/\/+$/, '')}/api`;

const AUTH_HUB_URL = 'https://accounts.empowered.vote';

export const session = createAccessTokenHolder({ apiBase: ACCOUNTS_API_BASE });

export type SessionStatus = 'authenticated' | 'signed_out' | 'unavailable';

let ready: Promise<SessionStatus> | null = null;

/**
 * Start-up, once per page: delete what older builds stored, strip any
 * `#access_token=` from the address without using it, and ask the cookie.
 * Every caller shares the one check.
 */
export function initSession(): Promise<SessionStatus> {
  ready ??= (async () => {
    purgeStoredTokens(LEGACY_TOKEN_KEYS);
    // Audit F6-05: never accept a token from the address. A fragment carries no proof of who
    // put it there, so a link holding someone else's token would sign the visitor into that
    // account. Strip it (so it does not stay in the address bar, history or analytics) and
    // sign in from the cookie only.
    takeHashToken();
    return (await session.refresh()).status;
  })();
  return ready;
}

/** For tests: forget the start-up check and the token. */
export function resetSessionForTests(): void {
  ready = null;
  session.clear();
}

/** The sign-in page: the real one in production, the local copy in dev. */
export function loginUrl(returnUrl: string = window.location.href): string {
  return import.meta.env.DEV
    ? `/dev-sign-in?redirect=${encodeURIComponent(returnUrl)}`
    : `${AUTH_HUB_URL}/login?redirect=${encodeURIComponent(returnUrl)}`;
}

/** End the session: the accounts API clears its cookie, then the page forgets the token. */
export async function endSession(): Promise<void> {
  await signOutSession({ apiBase: ACCOUNTS_API_BASE, accessToken: session.get() });
  session.clear();
}
