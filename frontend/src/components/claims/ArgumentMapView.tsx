import { useId, useState } from 'react'
import type { ShapeNode } from '../../types'
import { describeNode } from '../../lib/claimLabel'
import { ArgumentFlowchart } from './ArgumentFlowchart'
import { ArgumentSunburst } from './ArgumentSunburst'

export type MapView = 'flowchart' | 'flowchart-horizontal' | 'sunburst'
// `short` is shown on phones, where the three full labels do not fit a row.
const VIEWS: { id: MapView; label: string; short: string }[] = [
  { id: 'flowchart', label: 'Flowchart (vertical)', short: 'Vertical' },
  { id: 'flowchart-horizontal', label: 'Flowchart (horizontal)', short: 'Horizontal' },
  { id: 'sunburst', label: 'Sunburst', short: 'Sunburst' },
]
// How each view reads, for the line under the map.
const VIEW_HINT: Record<MapView, string> = {
  flowchart: 'each row answers the one above it',
  'flowchart-horizontal': 'each column answers the one to its left',
  sunburst: 'outer rings answer inner ones',
}

/**
 * How much room the drawing gets.
 *
 * `band` is the map as it sits at the top of a community page: a fixed height
 * both views share, so switching tabs does not resize the band.
 *
 * `page` is the map as the whole point of a page. The flowchart's natural
 * shape is tall and narrow — one column per level across, one row per leaf
 * down — so a tall argument squeezed into a band's height becomes a sliver of
 * unreadable boxes. On a page it takes the full width and lets its height
 * follow, which is the same drawing at a size you can aim at.
 */
export type MapSize = 'band' | 'page'

const DRAWING_CLASS: Record<MapSize, { flowchart: string; sunburst: string }> = {
  // One box for both views, so switching keeps the band one size; each
  // drawing scales to fit it and sits centred.
  band: {
    flowchart: 'mx-auto block h-[20rem] w-full sm:h-[26rem]',
    sunburst: 'mx-auto block h-[20rem] w-full sm:h-[26rem]',
  },
  page: {
    flowchart: 'mx-auto block h-auto w-full',
    sunburst: 'mx-auto block h-auto w-full max-w-[34rem]',
  },
}

interface ArgumentMapViewProps {
  nodes: ShapeNode[]
  /** The claim marked as open. */
  focusedId: string
  /** A box or slice was picked. */
  onOpen: (id: string) => void
  size?: MapSize
  /** Arguments the drawings skip because their parent is missing. */
  unplaced?: number
  /** The shape is cut off: say so rather than let the drawing imply completeness. */
  cut?: boolean
  completeThroughDepth?: number | null
  /** Replaces the default "Argument map" title. */
  title?: string
}

/**
 * The argument at a glance: one drawing at a time, chosen with tabs, with the
 * legend and the line that names whatever is pointed at.
 *
 * Presentational and fetch-free, so the same map draws a community's argument
 * (ArgumentMap, which fetches) and the site's own published one (the
 * stewardship page, which holds its claims in `src/content/`). Keeping one
 * copy is the point: two maps drawn by two components drift, and then the
 * same argument reads differently on two pages.
 */
export function ArgumentMapView({
  nodes,
  focusedId,
  onOpen,
  size = 'band',
  unplaced = 0,
  cut = false,
  completeThroughDepth = null,
  title = 'Argument map',
}: ArgumentMapViewProps) {
  const headingId = useId()
  const tabId = useId()
  const [active, setActive] = useState<ShapeNode | null>(null)
  const [view, setView] = useState<MapView>('flowchart')

  const focused = nodes.find((n) => n.id === focusedId) ?? null
  const shown = active ?? focused
  const levels = nodes.reduce((m, n) => Math.max(m, n.depth), 0)
  const drawing = DRAWING_CLASS[size]

  if (nodes.length === 0) {
    return <p className="text-sm text-text-muted">Nobody has argued about this yet.</p>
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id={headingId} className="text-base font-semibold text-text-body">
          {title}
        </h2>
        <p className="text-xs text-text-muted">Point at an argument to read it; select it to open it.</p>
      </div>

      <div role="tablist" aria-label="How to show the map" className="mb-4 flex gap-4 overflow-x-auto border-b border-border-light sm:gap-5">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            id={`${tabId}-${v.id}`}
            aria-selected={view === v.id}
            aria-controls={`${tabId}-panel`}
            tabIndex={view === v.id ? 0 : -1}
            onClick={() => {
              setView(v.id)
              setActive(null)
            }}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
              e.preventDefault()
              const step = e.key === 'ArrowRight' ? 1 : VIEWS.length - 1
              const next = VIEWS[(VIEWS.findIndex((x) => x.id === view) + step) % VIEWS.length]
              setView(next.id)
              setActive(null)
              document.getElementById(`${tabId}-${next.id}`)?.focus()
            }}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-1 pb-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
              view === v.id
                ? 'border-text-primary text-text-primary'
                : 'border-transparent text-text-secondary hover:text-text-body'
            }`}
          >
            {/* The full label names the tab for screen readers at every width. */}
            <span className="sm:hidden" aria-hidden="true">{v.short}</span>
            <span className="sr-only sm:not-sr-only">{v.label}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${tabId}-panel`} aria-labelledby={`${tabId}-${view}`}>
        {view !== 'sunburst' ? (
          <ArgumentFlowchart
            direction={view === 'flowchart' ? 'vertical' : 'horizontal'}
            shape={nodes}
            focusedId={focusedId}
            activeId={active?.id ?? null}
            onActive={setActive}
            onOpen={onOpen}
            className={drawing.flowchart}
          />
        ) : (
          <ArgumentSunburst
            shape={nodes}
            focusedId={focusedId}
            activeId={active?.id ?? null}
            onActive={setActive}
            onOpen={onOpen}
            className={drawing.sunburst}
          />
        )}
      </div>

      {/* One legend for both views, so switching keeps the band one size.
          The chips carry black text in both themes: measured on the painted
          page, the light-mode gold with --color-text-body on it came to
          4.47:1, a hair under the floor, where black on the same gold is
          5.50:1. Dark mode already used black; this makes it one rule. */}
      <div aria-hidden="true" className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="grid h-3.5 w-3.5 place-items-center rounded-sm border border-claim-supports-edge bg-claim-supports text-[10px] font-bold leading-none text-black">+</span>
          Supports
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="grid h-3.5 w-3.5 place-items-center rounded-sm border border-claim-opposes-edge bg-claim-opposes text-[10px] font-bold leading-none text-black">−</span>
          Opposes
        </span>
        <span>
          {levels} {levels === 1 ? 'level' : 'levels'} deep ·{' '}
          {VIEW_HINT[view]}
        </span>
      </div>

      {/* What the pointer or keyboard is on, or the claim open now. */}
      <div aria-live="polite" className="mt-4 min-h-[2.75rem] rounded-lg border border-border-light bg-surface-primary px-3 py-2 text-sm">
        {shown ? (
          <p className="text-text-body">
            <span className="mr-2 text-[11px] font-semibold uppercase tracking-wide text-text-muted">
              {active ? 'Pointing at' : 'Open now'}
            </span>
            {describeNode(shown)}
          </p>
        ) : (
          <p className="text-text-muted">Point at an argument to read it.</p>
        )}
      </div>

      {unplaced > 0 && (
        <p className="mt-2 text-xs text-text-muted">
          {unplaced} {unplaced === 1 ? 'argument is' : 'arguments are'} not drawn: {unplaced === 1 ? 'it answers' : 'they answer'} one this map does not include.
        </p>
      )}
      {cut && (
        <p className="mt-2 text-xs text-text-muted">
          {completeThroughDepth === null
            ? 'This map is incomplete at every level.'
            : `This map is cut off below level ${completeThroughDepth}: some arguments there are not drawn.`}
        </p>
      )}
    </>
  )
}
