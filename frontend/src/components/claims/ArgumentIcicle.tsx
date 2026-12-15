import { useMemo, useState, useRef, useEffect, useCallback } from 'react'
import type { StewardshipClaim } from '../../types'
import { indexClaims, layoutIcicle, ancestry, weightOf } from '../../lib/icicle'

/**
 * An argument drawn as an icicle, navigated by zooming.
 *
 * The proposition is the left-hand column; every answer sits in the column to
 * its parent's right, in a band as tall as its share of the argument. Clicking
 * a band makes it the new left-hand column and gives its own answers the full
 * height. A trail above walks back out.
 *
 * The point of zooming rather than scrolling: the whole argument is always on
 * screen, so its shape — where the disagreement actually is, which objection
 * drew four replies and which drew none — is readable before a word is. A
 * scrolling map hides that behind the act of scrolling, and a paged one
 * destroys it outright.
 *
 * Bands are buttons in tree order, so Tab walks the argument and Enter goes
 * in. Escape goes back out. The side of an argument is carried by the colour
 * AND by the left edge — solid for supporting, dashed for opposing, the same
 * pair ClaimCard uses — so it survives being read without colour.
 */

interface ArgumentIcicleProps {
  claims: readonly StewardshipClaim[]
  /** Viewport height in px. Bands divide it; nothing scrolls. */
  height?: number
  /** Called whenever the reader lands on a claim, so a caller can show its text. */
  onSelect?: (claim: StewardshipClaim) => void
  /** Labels the figure for screen readers. */
  label: string
}

/** Below this many pixels a band cannot hold a readable line, so it holds a count instead. */
const LABEL_MIN_H = 15
/** Below this it cannot hold even that. */
const TICK_MIN_H = 5

export function ArgumentIcicle({ claims, height = 520, onSelect, label }: ArgumentIcicleProps) {
  const index = useMemo(() => indexClaims(claims), [claims])
  const [focusId, setFocusId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const [boxWidth, setBoxWidth] = useState(0)

  const rootId = index.rootId
  const activeFocus = focusId && index.byId.has(focusId) ? focusId : rootId

  // The band width decides whether a label fits, so the box is measured rather
  // than assumed. ResizeObserver rather than a window listener: the sidebar
  // opening changes this box without the window changing at all.
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    setBoxWidth(el.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) setBoxWidth(entry.contentRect.width)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const layout = useMemo(
    () => (activeFocus ? layoutIcicle(index, activeFocus) : null),
    [index, activeFocus],
  )
  const trail = useMemo(
    () => (activeFocus ? ancestry(index, activeFocus) : []),
    [index, activeFocus],
  )

  const choose = useCallback(
    (id: string) => {
      setSelectedId(id)
      const node = index.byId.get(id)
      if (node) onSelect?.(node.claim)
      // A claim with answers becomes the new view; a leaf has nothing to open
      // into, so it is selected where it stands rather than filling the frame
      // with one band.
      if (node && node.childIds.length > 0) setFocusId(id)
    },
    [index, onSelect],
  )

  const goBack = useCallback(() => {
    if (!activeFocus) return
    const node = index.byId.get(activeFocus)
    if (node?.parentId) {
      setFocusId(node.parentId)
      setSelectedId(node.parentId)
    }
  }, [index, activeFocus])

  if (!rootId || !layout) {
    return (
      <p className="text-sm text-text-secondary">
        This argument has no proposition to draw.
      </p>
    )
  }

  const colWidth = layout.columns > 0 ? boxWidth / layout.columns : 0

  return (
    <div>
      {/* The way back out. Always present, so the control does not appear and
          disappear as the reader moves and shift everything below it. */}
      <nav aria-label="Where you are in the argument" className="mb-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
        {trail.map((node, i) => {
          const isHere = i === trail.length - 1
          return (
            <span key={node.claim.id} className="flex items-center gap-1.5">
              {i > 0 && (
                <span className="text-text-muted" aria-hidden="true">
                  ›
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setFocusId(node.claim.id)
                  setSelectedId(node.claim.id)
                  onSelect?.(node.claim)
                }}
                aria-current={isHere ? 'true' : undefined}
                className={[
                  'max-w-[22ch] truncate rounded px-1.5 py-0.5 text-left focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
                  isHere
                    ? 'font-semibold text-text-body'
                    : 'text-text-secondary hover:bg-surface-hover hover:text-text-body',
                ].join(' ')}
              >
                {i === 0 ? 'The proposition' : shortLabel(node.claim.body)}
              </button>
            </span>
          )
        })}
      </nav>

      <div
        ref={boxRef}
        role="group"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            goBack()
          }
        }}
        className="relative w-full overflow-hidden rounded-xl border border-border-light bg-surface-secondary"
        style={{ height }}
      >
        {layout.bands.map((band) => {
          const px = band.height * height
          const claim = band.node.claim
          const beneath = weightOf(index, claim.id)
          const isSelected = selectedId === claim.id
          const side = claim.side

          if (px < TICK_MIN_H) {
            // Too small for any text. Still drawn, because a gap here would
            // read as "nothing is there", and still reachable, because the
            // band above it is not a substitute for it.
            return (
              <button
                key={claim.id}
                type="button"
                onClick={() => choose(claim.id)}
                title={claim.body}
                aria-label={`${sideWord(side)}: ${shortLabel(claim.body)}`}
                className={[
                  'absolute block focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring',
                  bandTint(side),
                ].join(' ')}
                style={{
                  left: `${band.left * 100}%`,
                  top: `${band.top * 100}%`,
                  width: `${band.width * 100}%`,
                  height: `${band.height * 100}%`,
                }}
              />
            )
          }

          return (
            <button
              key={claim.id}
              type="button"
              onClick={() => choose(claim.id)}
              title={claim.body}
              aria-label={`${sideWord(side)}: ${claim.body}`}
              className="absolute block p-[1.5px] text-left focus:outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring"
              style={{
                left: `${band.left * 100}%`,
                top: `${band.top * 100}%`,
                width: `${band.width * 100}%`,
                height: `${band.height * 100}%`,
              }}
            >
              <span
                className={[
                  'flex h-full w-full flex-col justify-center overflow-hidden rounded-[3px] px-2',
                  bandTint(side),
                  edgeFor(side),
                  isSelected ? 'ring-2 ring-inset ring-text-primary' : '',
                ].join(' ')}
              >
                {px >= LABEL_MIN_H ? (
                  <span
                    className="block overflow-hidden text-[11px] leading-[1.25] text-text-body"
                    style={{
                      display: '-webkit-box',
                      WebkitBoxOrient: 'vertical',
                      WebkitLineClamp: Math.max(1, Math.floor((px - 6) / 14)),
                    }}
                  >
                    {clampForWidth(claim.body, colWidth)}
                  </span>
                ) : (
                  <span className="block truncate text-[9px] leading-none text-text-body" aria-hidden="true">
                    {beneath > 0 ? `+${beneath}` : '·'}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      <p className="mt-2 text-xs text-text-secondary">
        Click a claim to open what answers it. Escape goes back out.
        {index.unplaced > 0 && ` ${index.unplaced} claim${index.unplaced === 1 ? '' : 's'} could not be placed.`}
      </p>
    </div>
  )
}

function sideWord(side: StewardshipClaim['side']): string {
  if (side === 'supports') return 'Supporting'
  if (side === 'opposes') return 'Opposing'
  return 'The proposition'
}

// Tint rather than a flat fill, so the body text keeps the page's own colour
// and its contrast in both themes. The side is carried by the left edge as
// well, which is what survives when the colour does not.
function bandTint(side: StewardshipClaim['side']): string {
  if (side === 'supports') return 'bg-claim-supports/20 dark:bg-claim-supports/25'
  if (side === 'opposes') return 'bg-claim-opposes/20 dark:bg-claim-opposes/25'
  return 'bg-surface-card'
}

function edgeFor(side: StewardshipClaim['side']): string {
  if (side === 'supports') return 'border-l-[3px] border-l-claim-supports [border-left-style:solid]'
  if (side === 'opposes') return 'border-l-[3px] border-l-claim-opposes [border-left-style:dashed]'
  return 'border-l-[3px] border-l-ev-teal dark:border-l-ev-teal-light [border-left-style:solid]'
}

/** A band's first clause, for a trail entry or a tooltip-sized label. */
function shortLabel(body: string): string {
  const firstSentence = body.split(/(?<=[.?!])\s/)[0] ?? body
  return firstSentence.length > 70 ? `${firstSentence.slice(0, 69).trimEnd()}…` : firstSentence
}

/**
 * How much text a band can hold, from how wide its column is. A narrow column
 * with a long sentence in it renders as a grey smear; cutting it at a word
 * keeps the first clause, which is the part that identifies the claim.
 */
function clampForWidth(body: string, colWidth: number): string {
  if (colWidth <= 0) return body
  // ~5.6px per character at 11px, times the lines a band can show at most.
  const budget = Math.max(12, Math.floor((colWidth - 18) / 5.6) * 6)
  if (body.length <= budget) return body
  const cut = body.slice(0, budget)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > budget * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}
