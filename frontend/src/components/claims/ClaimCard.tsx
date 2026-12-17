import type { Claim, ClaimSide } from '../../types'
import { ImpactControl } from './ImpactControl'

interface ClaimCardProps {
  claim: Claim
  onOpen: (id: string) => void
  /**
   * Whether this reader may rate this argument (canRateClaims() and the claim
   * still taking ratings). When false the card shows the aggregate bar only.
   */
  canRate?: boolean
}

const SIDE_LABEL: Record<ClaimSide, string> = {
  supports: 'Supports',
  opposes: 'Opposes',
}

// The side must survive greyscale, so it is carried without colour twice: the
// word (the column heading on screen, and on the card for screen readers) and
// the border style. Colour is the third signal, never the only one. Replies are
// added from the + on the column heading once the card is opened, not here.

const SIDE_BORDER: Record<ClaimSide, string> = {
  supports: 'border-l-claim-supports-line [border-left-style:solid]',
  opposes: 'border-l-claim-opposes-line [border-left-style:solid]',
}

export function ClaimCard({ claim, onOpen, canRate = false }: ClaimCardProps) {
  // `side` is null on a root. A root is never asked for inside a column, but it
  // must render rather than crash if it is.
  const side = claim.side
  // `body` is '' on a hidden claim — that is the tombstone, not missing data.
  const isTombstone = claim.isHidden || claim.body.trim() === ''

  // Two parts: the button that opens the argument, then the rating under it.
  // The rating is a radiogroup, and an interactive control may not nest inside
  // a <button>, so the card is a box holding the two side by side.
  return (
    <div
      data-side={side ?? 'none'}
      className={[
        'overflow-hidden rounded-lg border border-l-4 border-border-light bg-surface-card shadow-sm',
        side ? SIDE_BORDER[side] : 'border-l-border-medium',
      ].join(' ')}
    >
    <button
      type="button"
      onClick={() => onOpen(claim.id)}
      className={[
        'group block w-full p-4 text-left transition-colors hover:bg-surface-hover',
        'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring',
      ].join(' ')}
    >
      <div className="flex items-start">
        {/* The column heading names the side on screen; the word stays here
            for screen readers, and the border style keeps it in greyscale. */}
        {side && <span className="sr-only">{SIDE_LABEL[side]}</span>}

        {isTombstone ? (
          <p className="flex-1 italic leading-relaxed text-text-muted">This claim was removed.</p>
        ) : (
          <p className="flex-1 leading-relaxed text-text-body">{claim.body}</p>
        )}
      </div>

      {/* Under the claim: how far the argument goes below it and who wrote it. */}
      <div className="mt-3 space-y-1.5 text-xs text-text-muted">
        {/* The merge target may be outside this payload, so the card says a
            merge happened and names nothing it cannot show. */}
        {!isTombstone && claim.mergedInto && <p>Merged into another claim</p>}

        <div className="flex items-center gap-3">
          {/* The structure survives hiding even when the text does not, so the
              per-side child counts stay on a tombstone. */}
          <span className="whitespace-nowrap">
            {claim.childSupports} supporting {'·'} {claim.childOpposes} opposing
          </span>

          <span className="ml-auto flex flex-shrink-0 items-center gap-1">
            {/* No fallback name: a null pseudonym means no byline, never an
                invented one. */}
            {!isTombstone && claim.authorPseudonym && <span data-byline>{claim.authorPseudonym}</span>}
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
              className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5"
            >
              <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
            </svg>
          </span>
        </div>
      </div>
    </button>

    {/* The rating, under each argument: the aggregate bar, and the scale for
        a reader who may rate. Re-keyed per claim so an in-flight rating never
        shows under another argument. */}
    {!isTombstone && (
      <div className="border-t border-border-light px-4 pb-3 pt-3 text-xs text-text-muted">
        <ImpactControl
          key={claim.id}
          claimId={claim.id}
          side={side}
          impact={claim.impact}
          ratingCount={claim.ratingCount}
          myRating={claim.myRating}
          canRate={canRate && !claim.mergedInto}
        />
      </div>
    )}
    </div>
  )
}
