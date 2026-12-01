import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AuthContext, type AccessState, type AccountUser } from './auth';
import { ACCOUNTS_API_BASE, endSession, initSession, loginUrl, session } from '../lib/session';

// This file exports <AuthProvider> and nothing else on purpose. The context,
// its types and useAuth live in ./auth, because a module that exports a
// component alongside anything else loses fast refresh and reloads the whole
// page on every edit (react-refresh/only-export-components).

// The access token lives in memory (src/lib/session.ts, security audit F6-04);
// nothing here reads or writes browser storage.

const INFORM: AccessState = { state: 'inform' };

async function fetchMe(token: string): Promise<Response> {
  return fetch(`${ACCOUNTS_API_BASE}/account/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

/**
 * Who holds the in-memory token. A 401 asks the cookie for a fresh token and
 * retries once; only a cookie that says "signed out" clears it. A server or
 * network failure keeps the token (the reader is shown as not connected for
 * now, and AuthProvider asks again when the tab comes back).
 */
async function detectUserState(): Promise<AccessState> {
  const token = session.get();
  if (!token) return INFORM;
  try {
    let response = await fetchMe(token);
    if (response.status === 401) {
      const refreshed = await session.refresh();
      if (refreshed.status !== 'authenticated') return INFORM;
      response = await fetchMe(refreshed.accessToken);
      if (response.status === 401) return INFORM;
    }
    if (!response.ok) return INFORM;
    const user: AccountUser = await response.json();
    if (user.tier === 'inform') return INFORM;
    if (!user.completed_onboarding) return { state: 'connected_no_compass', user };
    return { state: 'connected', user };
  } catch {
    return INFORM;
  }
}

// Must be mounted inside a QueryClientProvider, as it is in main.tsx: signing
// out has to be able to drop what the previous reader's requests brought back.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  // 'loading' until the start-up session check finishes: the header and
  // AuthGate show no "Sign in" while it is, so a signed-in reader never sees
  // a signed-out flash.
  const [auth, setAuth] = useState<AccessState>({ state: 'loading' });
  const queryClient = useQueryClient();
  const authRef = useRef(auth);
  useEffect(() => {
    authRef.current = auth;
  }, [auth]);
  useEffect(() => {
    let alive = true;
    const update = (next: AccessState) => {
      if (alive) setAuth(next);
    };
    // One shared start-up check (the cookie only; a token in the address is refused), then the account.
    void initSession().then(detectUserState).then(update);

    // Sign-in usually completes in a NEW tab (AuthGate and a 401 in apiFetch
    // open it there), which sets the accounts cookie but cannot reach this
    // tab's memory. So while this tab is not connected, ask the cookie again
    // whenever the reader comes back to it.
    let checking = false;
    async function recheck() {
      if (checking || document.visibilityState === 'hidden') return;
      if (authRef.current.state !== 'inform') return;
      checking = true;
      try {
        if (!session.get()) {
          const result = await session.refresh();
          if (result.status !== 'authenticated') return;
        }
        update(await detectUserState());
      } finally {
        checking = false;
      }
    }
    window.addEventListener('focus', recheck);
    window.addEventListener('online', recheck);
    document.addEventListener('visibilitychange', recheck);

    // Signed out elsewhere on the page: a 401 the cookie could not fix.
    const unsubscribe = session.subscribe((token) => {
      if (!token) update(INFORM);
    });
    return () => {
      alive = false;
      window.removeEventListener('focus', recheck);
      window.removeEventListener('online', recheck);
      document.removeEventListener('visibilitychange', recheck);
      unsubscribe();
    };
  }, []);
  function signIn(redirectBack?: string) {
    window.location.href = loginUrl(redirectBack ?? window.location.href);
  }
  async function signOut() {
    // The accounts API clears its cookie first, then the page forgets the token.
    await endSession();
    // Everything in the cache was fetched as the reader who is leaving, and
    // some of it — any claim body — carries their own ratings. The viewer key
    // already stops it being served back, so this is the second lock rather
    // than the only one: clear() drops the bodies themselves rather than
    // leaving them in memory under a key nobody asks for any more.
    queryClient.clear();
    setAuth(INFORM);
  }
  return (
    <AuthContext.Provider value={{ auth, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
