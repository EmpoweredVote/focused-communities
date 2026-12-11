import { useState } from 'react'
import { DEMO_ACCOUNT, demoStartingPosition, type DemoTier } from '../mocks/demoPosition'

export type MyPosition =
  /** No answer to show: the API does not serve one yet, or the reader is not signed in. */
  | { kind: 'none' }
  /** The reader's answer. `counts` is false for Inform accounts, whose answer stays private. */
  | { kind: 'known'; tier: DemoTier; counts: boolean; chairText: string | null; choose: (text: string) => void; demo: true }

/**
 * The reader's own position on this season's ladder.
 *
 * Only the dev demo account (src/mocks/demoPosition.ts) returns one today;
 * every real reader gets `none` until the API serves an answer. The choice is
 * keyed by chair text and season, so switching seasons starts from that
 * season's own answer instead of carrying a stale one across.
 */
export function useMyPosition(seasonNumber: number | undefined, chairTexts: string[]): MyPosition {
  // Picks made in this visit, per season. Undefined means "not changed yet".
  const [picked, setPicked] = useState<Record<number, string>>({})

  if (!DEMO_ACCOUNT || seasonNumber === undefined) return { kind: 'none' }

  const choice = picked[seasonNumber]
  const chairText =
    choice !== undefined && chairTexts.includes(choice) ? choice : demoStartingPosition(chairTexts)

  return {
    kind: 'known',
    tier: DEMO_ACCOUNT,
    counts: DEMO_ACCOUNT !== 'inform',
    chairText,
    choose: (text) => setPicked((p) => ({ ...p, [seasonNumber]: text })),
    demo: true,
  }
}
