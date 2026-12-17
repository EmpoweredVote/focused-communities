import { useId, type ReactNode } from 'react'
import type { Claim, ClaimSide } from '../../types'
import { ClaimCard } from './ClaimCard'

/**
 * One side of the argument, as much of it as has been asked for.
 *
 * `total` is the parent's own count for this side and `hasMore` is the
 * server's word on whether the page the reader is looking at is the whole
 * side. Both are here because a column that decides emptiness from
 * `claims.length === 0` alone prints "No supporting arguments yet." over an
 * arbitrary prefix of a longer list — and the arguments that fall off the end
 * are not random: impact leads the sort, so what vanishes is whatever the
 * community rated lowest.
 */
export interface ColumnFeed {
  claims: Claim[]
  /** The parent claim's own count for this side, straight from the server. */
  total: number
  hasMore: boolean
  isFetching: boolean
  /** A failed request for a later page: the message and the URL that failed. */
  error: string | null
  requestPath: string | null
  onShowMore: () => void
}

interface ClaimColumnsProps {
  supports: ColumnFeed
  opposes: ColumnFeed
  onOpen: (id: string) => void
  /** Whether the reader may rate a given argument in the columns. */
  canRate?: (claim: Claim) => boolean
  /**
   * Open the form that adds an argument on this side of the claim in focus.
   * Omit it and the headings offer no + (a reader who may not add, or a claim
   * that takes no new arguments).
   */
  onAdd?: (side: ClaimSide) => void
  /** The side whose form is open, and the form, drawn under that heading. */
  adding?: ClaimSide | null
  addForm?: ReactNode
}

interface ColumnProps extends ColumnFeed {
  side: ClaimSide
  heading: string
  /** "supporting arguments" / "opposing arguments", written out per side. */
  what: string
  onOpen: (id: string) => void
  canRate?: (claim: Claim) => boolean
  onAdd?: (side: ClaimSide) => void
  adding?: boolean
  addForm?: ReactNode
}

const ADD_LABEL: Record<ClaimSide, string> = {
  supports: 'Add a supporting argument',
  opposes: 'Add an opposing argument',
}
// The button is filled with the side's bright colour (brand yellow, green) in
// both modes and the + is black, which beats white on both: 14.4:1 vs 1.5:1
// on the yellow, 12.1:1 vs 1.7:1 on the green. In light mode the border is the
// side's deeper colour, which holds the circle against the white card.
const PLUS_ICON: Record<ClaimSide, string> = {
  supports: 'fill-black',
  opposes: 'fill-black',
}
const PLUS_OFF: Record<ClaimSide, string> = {
  supports: 'border-claim-supports-edge bg-claim-supports hover:brightness-105 dark:hover:brightness-110',
  opposes: 'border-claim-opposes-edge bg-claim-opposes hover:brightness-105 dark:hover:brightness-110',
}
const PLUS_ON: Record<ClaimSide, string> = {
  supports: 'border-claim-supports-edge bg-claim-supports',
  opposes: 'border-claim-opposes-edge bg-claim-opposes',
}

// The side colour lives in the rule under the heading, never in the heading's
// own `color:`. The rule takes the -line shade, which clears 3:1 on the card.
const SIDE_RULE: Record<ClaimSide, string> = {
  supports: 'border-claim-supports-line',
  opposes: 'border-claim-opposes-line',
}

function Column({
  side,
  heading,
  what,
  claims,
  total,
  hasMore,
  isFetching,
  error,
  requestPath,
  onShowMore,
  onOpen,
  canRate,
  onAdd,
  adding = false,
  addForm,
}: ColumnProps) {
  const headingId = useId()
  // Three different things, kept apart the way the band above keeps loading,
  // failed and empty apart: this side is genuinely empty; this side is counted
  // as non-empty and still came back with nothing; this side is a prefix.
  const isEmpty = claims.length === 0 && !hasMore
  return (
    <section data-column={side} aria-labelledby={headingId}>
      {/* Rendered at every width: the heading is the thing that tells a reader
          which half of the argument they are in once the columns stack. */}
      <div className={`mb-2 flex items-center justify-between gap-2 border-b-2 pb-1 ${SIDE_RULE[side]}`}>
        <h3 id={headingId} className="text-sm font-semibold uppercase tracking-wide text-text-body">
          {heading}
        </h3>
        {onAdd && (
          <button
            type="button"
            data-add-side={side}
            aria-label={ADD_LABEL[side]}
            title={ADD_LABEL[side]}
            aria-expanded={adding}
            onClick={() => onAdd(side)}
            className={[
              'grid h-7 w-7 place-items-center rounded-full border transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
              adding ? PLUS_ON[side] : PLUS_OFF[side],
            ].join(' ')}
          >
            <svg
              viewBox="0 0 20 20"
              aria-hidden="true"
              className={`h-4 w-4 transition-transform ${adding ? 'rotate-45 fill-black' : PLUS_ICON[side]}`}
            >
              <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
            </svg>
          </button>
        )}
      </div>

      {/* The form for a new argument on this side, under its heading. */}
      {adding && addForm && <div className="mb-3">{addForm}</div>}

      {claims.length > 0 && (
        <ul className="space-y-2">
          {claims.map((claim) => (
            <li key={claim.id}>
              <ClaimCard claim={claim} onOpen={onOpen} canRate={canRate?.(claim) ?? false} />
            </li>
          ))}
        </ul>
      )}

      {isEmpty && total === 0 && (
        <p className="text-xs italic text-text-muted">No {what} yet.</p>
      )}

      {/* The count and the column disagree. Saying "none yet" here would be the
          louder half of a contradiction two lines apart, and the false one. */}
      {isEmpty && total > 0 && (
        <p data-column-shortfall={side} className="text-xs text-text-secondary">
          This claim is counted as having {total} {what}, and none of them came back here.
        </p>
      )}

      {hasMore && (
        <button
          type="button"
          data-show-more={side}
          onClick={onShowMore}
          disabled={isFetching}
          className="mt-2 w-full rounded-lg border border-border-medium px-3 py-1.5 text-xs text-text-secondary transition-colors hover:bg-surface-hover disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          {isFetching ? `Loading more ${what}…` : `Show more ${what}`}
        </button>
      )}

      {error && (
        <p data-column-error={side} role="alert" className="mt-2 text-xs text-text-secondary">
          More {what} could not be loaded, so this side is only part of what is there.{' '}
          <code className="text-text-muted">
            {requestPath} — {error}
          </code>
        </p>
      )}
    </section>
  )
}

export function ClaimColumns({
  supports,
  opposes,
  onOpen,
  canRate,
  onAdd,
  adding = null,
  addForm,
}: ClaimColumnsProps) {
  return (
    // Stacks below `sm` rather than collapsing: an empty side is still a side,
    // and its heading and empty line hold the split open.
    <div data-claim-columns className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Column
        {...supports}
        side="supports"
        heading="Supports"
        what="supporting arguments"
        onOpen={onOpen}
        canRate={canRate}
        onAdd={onAdd}
        adding={adding === 'supports'}
        addForm={addForm}
      />
      <Column
        {...opposes}
        side="opposes"
        heading="Opposes"
        what="opposing arguments"
        onOpen={onOpen}
        canRate={canRate}
        onAdd={onAdd}
        adding={adding === 'opposes'}
        addForm={addForm}
      />
    </div>
  )
}
