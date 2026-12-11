import type { Claim, ClaimSide } from '../../types'
import { ImpactControl } from './ImpactControl'

interface ClaimCardProps {
  claim: Claim
  onOpen: (id: string) => void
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
  supports: 'border-l-claim-supports [border-left-style:solid]',
  opposes: 'border-l-claim-opposes [border-left-style:dashed]',
}

export function ClaimCard({ claim, onOpen }: ClaimCardProps) {
  // `side` is null on a root. A root is never asked for inside a column, but it
  // must render rather than crash if it is.
  const side = claim.side
  // `body` is '' on a hidden claim — that is the tombstone, not missing data.
  const isTombstone = claim.isHidden || claim.body.trim() === ''

  return (
    <button
      type="button"
      data-side={side ?? 'none'}
      onClick={() => onOpen(claim.id)}
      className={[
        'group block w-full rounded-lg border border-l-4 border-border-light bg-surface-card p-4 text-left',
        'shadow-sm transition-colors hover:bg-surface-hover',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
        side ? SIDE_BORDER[side] : 'border-l-border-medium',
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

      {/* Under the claim: how it is rated, then how far the argument goes
          below it and who wrote it. Two fixed rows, so the card reads the same
          in one column or two. */}
      <div className="mt-3 space-y-1.5 text-xs text-text-muted">
        {!isTombstone && (
          // The one impact readout on a card, and it lives in ImpactControl so
          // that a card and an opened claim cannot drift into two different
          // bars. `canRate` is false here, and is not a prop of the card: a
          // card is itself a <button>, an interactive control may not nest
          // inside one, and a column card is for moving to a claim rather than
          // rating it. The scale belongs to the claim the reader has opened.
          <div className="max-w-[12rem]">
            <ImpactControl
              claimId={claim.id}
              side={side}
              impact={claim.impact}
              ratingCount={claim.ratingCount}
              myRating={claim.myRating}
              canRate={false}
            />
          </div>
        )}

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
  )
}
