import { useId, useState } from 'react'
import type { Claim } from '../../types'
import { stackIndent, stackIndentFlat } from '../../lib/claimStack'

interface FocusedClaimProps {
  claim: Pick<Claim, 'id' | 'side' | 'body' | 'isHidden' | 'mergedInto' | 'childSupports' | 'childOpposes'>
  /** How many claims sit above this one in the trail (0 on the main claim). */
  depth: number
  /**
   * The whole argument's size, shown on the main claim only. Pass null when
   * the caller cannot count it (a cut map cannot).
   */
  stats?: { arguments: number; levels: number } | null
}

/**
 * The claim the reader is on, under the trail of claims it answers.
 *
 * An article, not a ClaimCard: a card is a <button> that moves you somewhere,
 * and this is the claim you are already on. Shared by a community's argument
 * (ArgumentTree, fetched) and the site's own published one (the stewardship
 * page, held in `src/content/`), so the two read the same.
 */
export function FocusedClaim({ claim, depth, stats = null }: FocusedClaimProps) {
  const explainerId = useId()
  const [explainerOpen, setExplainerOpen] = useState(false)

  return (
    <article
      data-focused-claim={claim.id}
      style={{ marginLeft: stackIndent(depth) }}
      className={`relative rounded-lg border border-border-light bg-surface-card p-5 ${
        depth > 0 ? 'mt-2 ring-1 ring-text-primary' : 'mt-3'
      }`}
    >
      {depth > 0 && (
        <span
          aria-hidden="true"
          className="absolute -left-3 -top-2 h-8 w-3 rounded-bl-md border-b border-l border-border-medium"
        />
      )}
      {/* What the reader is looking at: the argument's main claim, or one
          argument opened from a column. Side is relative to the claim it
          answers, which is why the opened one says "argument", not which
          claim above it is its parent (the trail cannot promise that). */}
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-primary">
        {claim.side === null ? (
          <>
            Main claim
            <button
              type="button"
              aria-expanded={explainerOpen}
              aria-controls={explainerId}
              aria-label="How this works"
              onClick={() => setExplainerOpen((o) => !o)}
              className="grid h-5 w-5 place-items-center rounded-full text-text-secondary normal-case hover:bg-surface-hover hover:text-text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                <path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0ZM9 9a.75.75 0 0 0 0 1.5h.25v3.25a.75.75 0 0 0 1.5 0v-4A.75.75 0 0 0 10 9H9Z" clipRule="evenodd" />
              </svg>
            </button>
          </>
        ) : (
          <>
            <span aria-hidden="true">{claim.side === 'supports' ? '+' : '−'}</span>
            {claim.side === 'supports' ? 'Supporting argument' : 'Opposing argument'}
          </>
        )}
        {/* Same reason as the stack above: once the indent has stopped
            stepping, the step number is what places this claim. */}
        {stackIndentFlat(depth) && (
          <span className="font-normal normal-case text-text-muted">
            {'·'} step {depth}
          </span>
        )}
      </p>
      {claim.side === null && explainerOpen && (
        <div
          id={explainerId}
          data-testid="main-claim-explainer"
          className="mb-3 rounded-lg border border-border-light bg-surface-primary p-3 text-sm text-text-secondary"
        >
          <p className="font-semibold text-text-body">How this works</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            <li>This is the claim being argued about.</li>
            <li>Supporting arguments are reasons it is true; opposing arguments are reasons it is not.</li>
            <li>Every argument can be argued about too. Open one to see the arguments for and against it.</li>
            <li>Rate how much an argument matters. Stronger arguments rise to the top of their column.</li>
            <li>The Argument map tab shows the whole argument, with each one under the argument it answers.</li>
          </ul>
        </div>
      )}
      {claim.isHidden || claim.body.trim() === '' ? (
        <p className="text-lg italic leading-relaxed text-text-muted">This claim was removed.</p>
      ) : (
        <p className="text-lg font-semibold leading-snug text-text-body">{claim.body}</p>
      )}
      <p className="mt-3 text-sm text-text-secondary">
        {claim.childSupports} supporting {'·'} {claim.childOpposes} opposing
        {claim.side === null && stats && stats.arguments > 0 && (
          <span data-testid="main-claim-stats">
            {' · '}
            {stats.arguments} arguments in all {'·'} {stats.levels}{' '}
            {stats.levels === 1 ? 'level' : 'levels'} deep
          </span>
        )}
      </p>
      {/* The same mark the card and the map give this claim. Without it,
          zooming in is where a merged claim turns back into an ordinary
          one — exactly where the reader is looking hardest. The target
          may be outside this payload, so it is named nowhere. */}
      {claim.mergedInto && (
        <p data-testid="focused-claim-merged" className="mt-1 text-xs text-text-muted">
          Merged into another claim
        </p>
      )}
    </article>
  )
}
