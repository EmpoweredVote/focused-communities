import { useState } from 'react'
import type { BreadcrumbItem, ClaimSide } from '../../types'
import { stackIndent, stackIndentFlat } from '../../lib/claimStack'

interface ClaimStackProps {
  trail: BreadcrumbItem[]
  onJump: (id: string) => void
}


const SIDE_SIGN: Record<ClaimSide, string> = { supports: '+', opposes: '−' }
const SIDE_LABEL: Record<ClaimSide, string> = {
  supports: 'Supporting argument',
  opposes: 'Opposing argument',
}
const SIDE_EDGE: Record<ClaimSide, string> = {
  supports: 'border-l-claim-supports-line [border-left-style:solid]',
  opposes: 'border-l-claim-opposes-line [border-left-style:solid]',
}

// Long trails fold in the middle, as the breadcrumb did: the main claim and
// the last two steps stay, with a button for the rest.
const HEAD = 1
const TAIL = 2

/**
 * The trail above the claim in focus as a stack of boxes: the main claim on
 * top at full width, each step down in a smaller box set further in, so the
 * reader sees how deep they are and what each argument answers. Any box jumps
 * back to that claim.
 *
 * Same data and the same caveat as ClaimBreadcrumb: the trail may be clipped at
 * its deep end with nothing in the payload saying so, so nothing here calls the
 * last box "the parent". Keeps the breadcrumb's landmark name and data-step
 * hooks so the two are interchangeable.
 */
export function ClaimStack({ trail, onJump }: ClaimStackProps) {
  const [unfolded, setUnfolded] = useState(false)
  if (trail.length === 0) return null

  const fold = !unfolded && trail.length > HEAD + TAIL + 1
  const hidden = fold ? trail.length - HEAD - TAIL : 0
  const shown: ({ item: BreadcrumbItem; step: number } | { gap: number; step: number })[] = fold
    ? [
        { item: trail[0], step: 0 },
        { gap: hidden, step: 1 },
        ...trail.slice(trail.length - TAIL).map((item, i) => ({ item, step: trail.length - TAIL + i })),
      ]
    : trail.map((item, step) => ({ item, step }))

  return (
    <nav aria-label="Trail above this claim">
      <ol className="space-y-2">
        {shown.map((entry) => {
          const indent = { marginLeft: stackIndent(entry.step) }
          if ('gap' in entry) {
            return (
              <li key="gap" style={indent}>
                <button
                  type="button"
                  onClick={() => setUnfolded(true)}
                  className="rounded border border-dashed border-border-medium px-3 py-1 text-xs text-text-secondary hover:bg-surface-hover"
                >
                  Show {entry.gap} more {entry.gap === 1 ? 'step' : 'steps'}
                </button>
              </li>
            )
          }
          const { item, step } = entry
          const removed = item.body.trim() === ''
          const isMain = item.side === null
          return (
            <li key={item.id} style={indent} className="relative">
              {/* The joint to the box above: a short line in from the left. */}
              {step > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -left-3 -top-2 h-[calc(50%+0.5rem)] w-3 rounded-bl-md border-b border-l border-border-medium"
                />
              )}
              <button
                type="button"
                data-step={item.id}
                data-side={item.side ?? 'none'}
                onClick={() => onJump(item.id)}
                className={[
                  'block w-full rounded-lg border border-border-light bg-surface-card text-left shadow-sm transition-colors',
                  'hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
                  isMain ? 'px-4 py-3' : `border-l-4 px-3 py-2 ${SIDE_EDGE[item.side!]}`,
                ].join(' ')}
              >
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  {isMain ? (
                    'Main claim'
                  ) : (
                    <>
                      <span aria-hidden="true">{SIDE_SIGN[item.side!]}</span>
                      {SIDE_LABEL[item.side!]}
                    </>
                  )}
                  {/* Where the indent has run out of room to step, geometry no
                      longer says what answers what, so the step number does. */}
                  {stackIndentFlat(step) && (
                    <span className="font-normal normal-case text-text-muted">{'·'} step {step}</span>
                  )}
                </span>
                {removed ? (
                  <span className="mt-0.5 block text-sm italic text-text-muted">This claim was removed.</span>
                ) : (
                  <span
                    className={`mt-0.5 block leading-snug text-text-body ${
                      isMain ? 'text-base font-semibold' : 'line-clamp-2 text-sm'
                    }`}
                  >
                    {item.body}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
