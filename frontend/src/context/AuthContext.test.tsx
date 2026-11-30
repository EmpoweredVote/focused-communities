import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './AuthContext'
import { useAuth } from './auth'
import { resetSessionForTests, session } from '../lib/session'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

beforeEach(() => {
  localStorage.clear()
  // The token lives in memory (src/lib/session.ts, audit F6-04).
  resetSessionForTests()
})

// Synthetic throughout: an obviously fake token and an obviously fake account.
const ACCOUNT = {
  id: 'test-user-a',
  tier: 'connected',
  account_standing: 'active',
  completed_onboarding: true,
  display_name: 'Demo Heron',
}

function Probe() {
  const { auth, signOut } = useAuth()
  return (
    <>
      <span data-testid="state">{auth.state}</span>
      <button type="button" onClick={() => void signOut()}>
        Sign out
      </button>
    </>
  )
}

describe('signOut (I3)', () => {
  it('drops what the leaving reader’s requests brought back', async () => {
    // The cookie gives the token; /account/me names the account; logout answers 200.
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({
        status: 200,
        ok: true,
        json: async () => (String(url).endsWith('/auth/session') ? { access_token: 'test-token-a' } : ACCOUNT),
      })),
    )
    const client = new QueryClient()
    // A claim body, which is the one kind of cached thing that carries the
    // reader's own rating.
    client.setQueryData(['claim', 'test-user-a', 'test-claim-a'], { node: { claim: { myRating: 9 } } })

    render(
      <QueryClientProvider client={client}>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('connected'))

    expect(session.get()).toBe('test-token-a')

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('inform'))
    expect(session.get()).toBeNull()
    expect(client.getQueryCache().getAll()).toHaveLength(0)
  })
})
