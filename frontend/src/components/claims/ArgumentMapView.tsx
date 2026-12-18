import { useId, useMemo, useState } from 'react'
import { layoutFlowchart } from '../../lib/flowchart'
import { layoutSunburst } from '../../lib/sunburst'
import type { ShapeNode } from '../../types'
import { describeNode } from '../../lib/claimLabel'
import { ArgumentFlowchart } from './ArgumentFlowchart'
import { ArgumentSunburst } from './ArgumentSunburst'

export type MapView = 'flowchart' | 'sunburst'
const VIEWS: { id: MapView; label: string }[] = [
  { id: 'flowchart', label: 'Flowchart' },
  { id: 'sunburst', label: 'Sunburst' },
]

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
  band: {
    flowchart: 'mx-auto block h-[17rem] w-auto max-w-full',
    sunburst: 'mx-auto block h-[17rem] w-auto max-w-full',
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
  /** Arguments dropped before building the shape. */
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
  unplaced: dropped = 0,
  cut = false,
  completeThroughDepth = null,
  title = 'Argument map',
}: ArgumentMapViewProps) {
  const headingId = useId()
  const tabId = useId()
  const [active, setActive] = useState<ShapeNode | null>(null)
  const [view, setView] = useState<MapView>('flowchart')

  // The flowchart can draw multiple roots. The sunburst can only draw one.
  const layout = useMemo(
    () => view === 'flowchart' ? layoutFlowchart(nodes) : layoutSunburst(nodes),
    [view, nodes],
  )
  const unplaced = dropped + layout.unplaced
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

      <div role="tablist" aria-label="How to show the map" className="mb-4 flex gap-5 border-b border-border-light">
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
              const next = VIEWS[(VIEWS.findIndex((x) => x.id === view) + 1) % VIEWS.length]
              setView(next.id)
              setActive(null)
              document.getElementById(`${tabId}-${next.id}`)?.focus()
            }}
            className={`-mb-px border-b-2 px-1 pb-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
              view === v.id
                ? 'border-text-primary text-text-primary'
                : 'border-transparent text-text-secondary hover:text-text-body'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${tabId}-panel`} aria-labelledby={`${tabId}-${view}`}>
        {'boxes' in layout ? (
          <ArgumentFlowchart
            layout={layout}
            focusedId={focusedId}
            activeId={active?.id ?? null}
            onActive={setActive}
            onOpen={onOpen}
            className={drawing.flowchart}
          />
        ) : (
          <ArgumentSunburst
            layout={layout}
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
          <span className="grid h-3.5 w-3.5 place-items-center rounded-sm bg-claim-supports text-[10px] font-bold leading-none text-black">+</span>
          Supports
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="grid h-3.5 w-3.5 place-items-center rounded-sm border border-dashed border-text-body bg-claim-opposes text-[10px] font-bold leading-none text-black dark:border-black">−</span>
          Opposes
        </span>
        <span>
          {levels} {levels === 1 ? 'level' : 'levels'} deep ·{' '}
          {view === 'flowchart' ? 'each column answers the one to its left' : 'outer rings answer inner ones'}
          {/* Impact shading is a light-mode cue (dark mode fills are solid). */}
          <span className="dark:hidden"> · stronger shade, higher impact</span>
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
          {unplaced} {unplaced === 1 ? 'argument is' : 'arguments are'} not drawn in this view.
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
