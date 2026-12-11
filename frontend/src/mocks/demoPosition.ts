// Stands in for: GET /api/communities/:id/seasons/:n/my-position and
// PUT /api/communities/:id/seasons/:n/my-position — not yet served by the API.
// The reader's own compass answer for this topic, and the way to change it from
// here (which should also update their compass).
//
// Opt-in, dev only: `VITE_DEMO_ACCOUNT=inform npm run dev` or
// `VITE_DEMO_CLAIMS=1 VITE_DEMO_ACCOUNT=connected npm run dev` (the connected
// demo needs the demo tree: see DEMO_CONNECTED_USER below). Account data is
// off-limits for design work, so this fakes the signed-in reader for the
// Positions section only. Nothing else on the page sees it, and a change is
// held in memory, never written anywhere.
//
// Shape the real response should take (to agree with the API):
//   { data: { chairText: string | null, counts: boolean } }
// `counts` is false for an Inform account: its answer is for the reader alone
// and never moves the community (Connected and Empowered answers do).

import type { AccountUser } from '../context/auth'

export type DemoTier = 'inform' | 'connected'

const raw = import.meta.env.VITE_DEMO_ACCOUNT
export const DEMO_ACCOUNT: DemoTier | null =
  import.meta.env.DEV && (raw === 'inform' || raw === 'connected') ? raw : null

/**
 * The demo reader's starting answer: the middle position. Synthetic on purpose,
 * so it says nothing about any real reader; never derive it from account data.
 */
export function demoStartingPosition(chairTexts: string[]): string | null {
  if (chairTexts.length === 0) return null
  return chairTexts[Math.floor(chairTexts.length / 2)]
}

// The demo tree, read the same way apiFetch reads it. The synthetic Connected
// reader is gated on this as well as on the account flag, because the only
// place its writes can go is the in-memory tree: apiFetch intercepts a write
// solely inside `DEMO_CLAIMS && isDemoClaimPath(path)`. Without this, the
// connected demo on its own hands a reader the + and the rating scale over the
// LIVE tree, and every write leaves the browser unauthenticated, 401s, and
// pops the sign-in page open in a new tab.
const DEMO_CLAIMS = import.meta.env.DEV && import.meta.env.VITE_DEMO_CLAIMS === '1'

/**
 * The demo reader as the argument tree sees it: a synthetic Connected account,
 * so the tree offers rating, "Add argument" and the card's + reply form. Only
 * for `VITE_DEMO_ACCOUNT=connected` together with `VITE_DEMO_CLAIMS=1`; an
 * Inform demo stays a reader who may not write, which is what the real gate
 * says. Never real account data.
 */
export const DEMO_CONNECTED_USER: AccountUser | null =
  DEMO_ACCOUNT === 'connected' && DEMO_CLAIMS
    ? {
        id: 'dddddddd-dddd-4ddd-8ddd-00000000a11c',
        tier: 'connected',
        account_standing: 'active',
        completed_onboarding: true,
        display_name: 'Demo reader',
      }
    : null
