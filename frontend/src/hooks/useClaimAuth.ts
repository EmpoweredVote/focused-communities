import { useAuth, type AuthContextValue } from '../context/auth'
import { DEMO_CONNECTED_USER } from '../mocks/demoPosition'

/**
 * useAuth, as the argument tree should read it.
 *
 * Normally that is exactly useAuth(). With the dev-only demo account
 * (`VITE_DEMO_CLAIMS=1 VITE_DEMO_ACCOUNT=connected`, src/mocks/demoPosition.ts)
 * the tree sees a synthetic Connected reader instead, so the reply and rating
 * flows can be shown without signing in to a real account. Writes in that mode
 * go to the in-memory demo tree (src/mocks/demoClaims.ts), never to the API —
 * which is why DEMO_CONNECTED_USER requires the demo tree too: it is the only
 * place apiFetch will take a write.
 */
export function useClaimAuth(): AuthContextValue {
  const real = useAuth()
  if (!DEMO_CONNECTED_USER) return real
  return { ...real, auth: { state: 'connected', user: DEMO_CONNECTED_USER } }
}
