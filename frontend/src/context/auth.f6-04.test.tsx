import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

/**
 * Security audit F6-04: Focused Communities kept the reader's access token in
 * localStorage (`ev_token`), where any script on the page could copy it. It now
 * keeps it in memory (src/lib/session.ts) and restores it from the accounts
 * API's httpOnly cookie (`/auth/session`).
 *
 * Each test plants a recognisable token where the old code could get one
 * (storage, the address, the session reply) and then reads every value
 * in both storage areas. The first assertion of the first test is the positive
 * control: the scan does see a planted value.
 *
 * Only modules that existed before the fix are imported, and only through
 * their public behaviour (AuthProvider, useAuth, apiFetch), so this file also
 * runs against the old code: that is how the fail-before count was taken.
 * Whether a token is held is read from the Authorization header apiFetch sends.
 */

const SECRET = 'AT-SECRET-must-never-be-stored'

// Synthetic throughout: an obviously fake account.
const ACCOUNT = {
  id: 'test-user-a',
  tier: 'connected',
  account_standing: 'active',
  completed_onboarding: true,
  display_name: 'Demo Heron',
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

function storedValues(): string[] {
  const out: string[] = []
  for (const store of [localStorage, sessionStorage]) {
    for (let i = 0; i < store.length; i++) out.push(store.getItem(store.key(i)!) ?? '')
    out.push(store.getItem('ev_token') ?? '')
  }
  return out
}
const holdsSecret = () => storedValues().some((v) => v.includes(SECRET))

type Route = (url: string, init?: RequestInit) => Response | undefined
let routes: Route[]
const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input)
  for (const r of routes) {
    const res = r(url, init)
    if (res) return res
  }
  return json(404, {})
})

const calls = (suffix: string) =>
  fetchMock.mock.calls.filter(([u]) => String(u).split('?')[0].endsWith(suffix))
const bearerOf = (init?: RequestInit) =>
  (init?.headers as Record<string, string> | undefined)?.Authorization ?? null
/** The bearer token the last request to `suffix` carried. */
const lastBearer = (suffix: string) => {
  const list = calls(suffix)
  return bearerOf(list[list.length - 1]?.[1])
}

const sessionGives = (token: string): Route => (url) =>
  url.endsWith('/auth/session') ? json(200, { access_token: token, refresh_token: 'RT' }) : undefined
const sessionAnswers = (status: number): Route => (url) =>
  url.endsWith('/auth/session') ? json(status, {}) : undefined
/** The first session check gives `token`; every later one gives `then`. */
const sessionGivesOnce = (token: string, then: () => Response): Route => {
  let asked = 0
  return (url) =>
    url.endsWith('/auth/session')
      ? asked++ === 0
        ? json(200, { access_token: token, refresh_token: 'RT' })
        : then()
      : undefined
}

let openSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.resetModules()
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState(null, '', '/')
  fetchMock.mockClear()
  routes = [
    (url) => (url.endsWith('/account/me') ? json(200, ACCOUNT) : undefined),
    (url) => (url.endsWith('/auth/logout') ? json(200, {}) : undefined),
    sessionAnswers(401),
  ]
  vi.stubGlobal('fetch', fetchMock)
  openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  openSpy.mockRestore()
})

async function load() {
  const { AuthProvider } = await import('./AuthContext')
  const { useAuth } = await import('./auth')
  const { apiFetch } = await import('../lib/apiFetch')

  function Probe() {
    const { auth, signOut } = useAuth()
    return (
      <>
        <span data-testid="state">{auth.state}</span>
        {auth.state === 'inform' && <span>Sign in</span>}
        <button type="button" onClick={() => void signOut()}>
          Sign out
        </button>
      </>
    )
  }

  const renderApp = () =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>,
    )
  const state = () => screen.getByTestId('state').textContent
  return { apiFetch, renderApp, state }
}

describe('Focused Communities keeps the access token out of browser storage (audit F6-04)', () => {
  it('restores the session from the cookie, deletes the old stored token and stores nothing', async () => {
    localStorage.setItem('ev_token', SECRET)
    sessionStorage.setItem('ev_token', SECRET)
    expect(holdsSecret()).toBe(true) // positive control: the scan sees a planted value
    routes.unshift(sessionGives(SECRET))

    const { apiFetch, renderApp, state } = await load()
    renderApp()
    // No signed-out flash: nothing says "Sign in" until the check finishes.
    expect(state()).toBe('loading')
    expect(screen.queryByText('Sign in')).toBeNull()
    await waitFor(() => expect(state()).toBe('connected'))

    await apiFetch('/api/thing')
    expect(lastBearer('/api/thing')).toBe(`Bearer ${SECRET}`)
    expect(holdsSecret()).toBe(false)
    expect(localStorage.getItem('ev_token')).toBeNull()
    expect(sessionStorage.getItem('ev_token')).toBeNull()
  })

  it('refuses a token in the address (audit F6-05)', async () => {
    // A link holding someone else's token must not sign the visitor into that
    // account. The cookie check answers 401: the visitor is not signed in.
    window.history.replaceState(null, '', `/#access_token=${SECRET}`)
    const { apiFetch, renderApp, state } = await load()
    renderApp()
    await waitFor(() => expect(state()).toBe('inform'))
    expect(window.location.hash).toBe('')

    await apiFetch('/api/thing')
    expect(lastBearer('/api/thing')).toBeNull()
    expect(calls('/account/me').some(([, init]) => bearerOf(init) === `Bearer ${SECRET}`)).toBe(false)
    expect(holdsSecret()).toBe(false)
  })

  it('asks the accounts cookie, with credentials, through the dev proxy', async () => {
    const { renderApp, state } = await load()
    renderApp()
    await waitFor(() => expect(state()).toBe('inform'))
    const [url, init] = calls('/auth/session')[0] ?? []
    expect(String(url)).toBe('/accounts-api/auth/session')
    expect(init?.credentials).toBe('include')
  })

  it('is signed out when the cookie gives no session', async () => {
    const { renderApp, state } = await load()
    renderApp()
    await waitFor(() => expect(state()).toBe('inform'))
    expect(holdsSecret()).toBe(false)
  })

  it('a 401 gets a new token from the cookie and retries once, storing nothing', async () => {
    routes.unshift(
      sessionGivesOnce('stale-token', () => json(200, { access_token: SECRET, refresh_token: 'RT' })),
    )
    routes.unshift((url, init) =>
      url.endsWith('/api/thing')
        ? bearerOf(init) === `Bearer ${SECRET}`
          ? json(200, { ok: true })
          : json(401, {})
        : undefined,
    )
    const { apiFetch } = await load()
    const res = await apiFetch('/api/thing')
    expect(res.ok).toBe(true)
    expect(calls('/api/thing')).toHaveLength(2)
    expect(openSpy).not.toHaveBeenCalled()
    expect(holdsSecret()).toBe(false)
  })

  it('a server error from the session check does NOT sign the reader out', async () => {
    routes.unshift(sessionGivesOnce('still-good', () => json(503, {})))
    routes.unshift((url) => (url.endsWith('/api/thing') ? json(401, {}) : undefined))
    const { apiFetch, renderApp, state } = await load()
    renderApp()
    await waitFor(() => expect(state()).toBe('connected'))

    await apiFetch('/api/thing')
    await apiFetch('/api/other')
    expect(lastBearer('/api/other')).toBe('Bearer still-good')
    expect(state()).toBe('connected')
  })

  it('a 401 on the account check with the session check down keeps the token', async () => {
    routes.unshift(sessionGivesOnce('still-good', () => json(503, {})))
    routes.unshift((url) => (url.endsWith('/account/me') ? json(401, {}) : undefined))
    const { apiFetch, renderApp, state } = await load()
    renderApp()
    await waitFor(() => expect(state()).toBe('inform'), { timeout: 4000 })

    await apiFetch('/api/other')
    expect(lastBearer('/api/other')).toBe('Bearer still-good')
  })

  it('picks up a sign-in finished in another tab when this tab gets focus back', async () => {
    const { renderApp, state } = await load()
    renderApp()
    await waitFor(() => expect(state()).toBe('inform'))

    routes.unshift(sessionGives(SECRET)) // the other tab set the cookie
    await act(async () => {
      fireEvent.focus(window)
    })
    await waitFor(() => expect(state()).toBe('connected'))
    expect(holdsSecret()).toBe(false)
  })

  it('signing out clears the cookie at the accounts API, then the token in memory', async () => {
    routes.unshift(sessionGives(SECRET))
    const { apiFetch, renderApp, state } = await load()
    renderApp()
    await waitFor(() => expect(state()).toBe('connected'))

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(state()).toBe('inform'))
    const [, init] = calls('/auth/logout')[0] ?? []
    expect(init?.method).toBe('POST')
    expect(init?.credentials).toBe('include')
    expect(bearerOf(init)).toBe(`Bearer ${SECRET}`)

    await apiFetch('/api/other')
    expect(lastBearer('/api/other')).toBeNull()
  })
})
