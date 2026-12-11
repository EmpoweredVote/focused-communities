import { demoThreadResponse } from '../mocks/demoThreads';
import { demoClaimResponse, demoClaimWrite, isDemoClaimPath } from '../mocks/demoClaims';
import { DEMO_CONNECTED_USER } from '../mocks/demoPosition';
import { initSession, loginUrl, session } from './session';

// The API now lives in the accounts engine under /fc (see FROZEN.md). Production builds set
// VITE_API_BASE_URL; the fallback keeps a build that forgot it pointed at the engine instead of
// at the static site itself, which would answer every /api call with index.html. In dev the
// base stays empty so /api goes through the Vite proxy (vite.config.ts).
const API_BASE =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.PROD ? 'https://accounts-api.empowered.vote/fc' : '');

// The Compass's own public API (categories, topics and their questions) lives in the same
// engine under /api rather than /fc/api. A path starting with COMPASS_PREFIX is sent there:
// through the Vite proxy in dev (vite.config.ts rewrites /compass-api -> /api), and straight to
// the engine in production, whose CORS list already names fc.empowered.vote.
export const COMPASS_PREFIX = '/compass-api';
const COMPASS_BASE =
  import.meta.env.VITE_COMPASS_API_BASE_URL ??
  // A staging deploy points VITE_API_BASE_URL at that engine's /fc. The Compass lives on the
  // same engine under /api, so derive it from whatever base is in play rather than falling
  // back to production and sending the two halves of the page to two environments.
  (import.meta.env.VITE_API_BASE_URL
    ? `${String(import.meta.env.VITE_API_BASE_URL).replace(/\/fc\/?$/, '')}/api`
    : import.meta.env.PROD
      ? 'https://accounts-api.empowered.vote/api'
      : COMPASS_PREFIX);

function resolveUrl(path: string): string {
  return path.startsWith(`${COMPASS_PREFIX}/`)
    ? `${COMPASS_BASE}${path.slice(COMPASS_PREFIX.length)}`
    : `${API_BASE}${path}`;
}

// Dev-only, opt-in synthetic threads (see src/mocks/demoThreads.ts).
const DEMO_THREADS = import.meta.env.DEV && import.meta.env.VITE_DEMO_THREADS === '1';

// Dev-only, opt-in synthetic argument tree (see src/mocks/demoClaims.ts). The
// claims API is built but not deployed, so these routes 404 against the live
// API; this is the same opt-in escape hatch as DEMO_THREADS, not a licence to
// invent data anywhere else. Unreachable in a production build.
const DEMO_CLAIMS = import.meta.env.DEV && import.meta.env.VITE_DEMO_CLAIMS === '1';

export type ApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: string;
      status: number;
      reason?: string;
      code?: string;
      mergedInto?: string;
    };

/**
 * The fields an error body can contribute. `error` is always a string, because
 * every caller treats it as one — `new Error(res.error)` appears in a dozen
 * hooks — and because one of the envelopes below would otherwise put an object
 * there.
 */
interface ErrorFields {
  error: string;
  reason?: string;
  code?: string;
  /**
   * CLAIM_MERGED's third field: the claim that now carries the argument. It is
   * the only refusal in the API with somewhere to go, and it is sent so a
   * client can offer that claim rather than lose what the contributor wrote.
   */
  mergedInto?: string;
}

/**
 * Reads whichever error envelope came back.
 *
 * Three shapes are on the wire and all three are real:
 *
 *   { error: 'Connected account required', reason: 'tier' }   tierGuards, engine auth
 *   { error: { code: 'CLAIM_NOT_FOUND', message: '...' } }    every claims route
 *   { reason: 'rate_limited' }                                the rate limiter
 *
 * The coded form is the one that matters here: the claims routes emit ~30
 * distinct codes, and several pairs share a status on purpose —
 * CLAIM_NOT_FOUND and ANCESTOR_NOT_VISIBLE are both 404, and the write route
 * takes real care to keep them apart. Without the code a client cannot.
 *
 * Nothing here may throw. Not every endpoint in this app answers in either
 * envelope, and a proxy returning an HTML error page is a failure to describe,
 * not a failure to report — so anything unrecognised leaves `fallback` standing.
 */
async function readErrorBody(response: Response, fallback: string): Promise<ErrorFields> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { error: fallback };
  }
  if (body === null || typeof body !== 'object') return { error: fallback };
  const { error, reason } = body as { error?: unknown; reason?: unknown };
  const fields: ErrorFields = { error: fallback };
  if (typeof error === 'string') {
    fields.error = error;
  } else if (error !== null && typeof error === 'object') {
    const { code, message, mergedInto } = error as {
      code?: unknown;
      message?: unknown;
      mergedInto?: unknown;
    };
    if (typeof message === 'string') fields.error = message;
    if (typeof code === 'string') fields.code = code;
    if (typeof mergedInto === 'string') fields.mergedInto = mergedInto;
  }
  if (typeof reason === 'string') fields.reason = reason;
  return fields;
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<ApiResult<T>> {
  if (DEMO_THREADS) {
    const method = (options?.method ?? 'GET').toUpperCase();
    if (method !== 'GET') {
      return { ok: false, error: 'Demo threads: writes are off', status: 0 };
    }
    const demo = demoThreadResponse(path);
    if (demo === null) return { ok: false, error: 'Not found', status: 404 };
    if (demo !== undefined) return { ok: true, data: demo as T };
  }
  if (DEMO_CLAIMS && isDemoClaimPath(path)) {
    // Writes are off, and only on the claim routes: the thread and community
    // routes are live and must keep working while the demo tree is on.
    const method = (options?.method ?? 'GET').toUpperCase();
    if (method !== 'GET') {
      // With the demo Connected account on, the demo tree takes writes in
      // memory so the reply flow can be shown; otherwise writes are off.
      if (DEMO_CONNECTED_USER) {
        let body: unknown;
        try {
          body = typeof options?.body === 'string' ? JSON.parse(options.body) : undefined;
        } catch {
          // Not JSON: the demo answers it as a request with no body.
        }
        const written = demoClaimWrite(path, method, body);
        if (written) return written as ApiResult<T>;
      }
      return { ok: false, error: 'Demo claims: writes are off', status: 0 };
    }
    const demo = demoClaimResponse(path);
    if (demo === null) return { ok: false, error: 'Not found', status: 404 };
    if (demo !== undefined) return { ok: true, data: demo as T };
  }
  // The token lives in memory (./session.ts, audit F6-04). Wait for the
  // start-up check so the first request of a signed-in visitor carries it.
  await initSession();
  const token = session.get();
  const send = (bearer: string | null) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options?.headers as Record<string, string> | undefined),
    };
    if (bearer) {
      headers['Authorization'] = `Bearer ${bearer}`;
    }
    return fetch(resolveUrl(path), { ...options, headers });
  };
  let response: Response;
  try {
    response = await send(token);
    // A 401 with a token: the token may just have expired. Ask the cookie for
    // a fresh one and retry once. If the session check itself fails (server or
    // network), the token is kept — a server error never signs anyone out.
    if (response.status === 401 && token) {
      const refreshed = await session.refresh();
      if (refreshed.status === 'unavailable') {
        return { ok: false, error: 'Could not check your sign-in. Try again shortly.', status: 401 };
      }
      if (refreshed.status === 'authenticated') {
        response = await send(refreshed.accessToken);
      }
    }
  } catch {
    return { ok: false, error: 'Network error', status: 0 };
  }
  if (response.status === 401) {
    // Sign-in opens in a new tab so this page keeps what the reader was doing.
    // When they come back, AuthProvider asks the cookie again (it listens for
    // the tab regaining focus while signed out).
    window.open(loginUrl(), '_blank');
    return { ok: false, error: 'Session expired - sign in to continue', status: 401 };
  }
  if (!response.ok) {
    // 403 keeps its own fallback: a refusal with a body this function cannot
    // read still says more as "Forbidden" than as a status line.
    const fallback =
      response.status === 403 ? 'Forbidden' : `Request failed (${response.status})`;
    return { ok: false, status: response.status, ...(await readErrorBody(response, fallback)) };
  }
  const data: T = await response.json();
  return { ok: true, data };
}
