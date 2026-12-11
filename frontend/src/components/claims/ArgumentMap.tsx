import { useState } from 'react'
import type { ShapeNode } from '../../types'
import { useFocusedClaim } from '../../hooks/useFocusedClaim'
import { useRootClaim, useTreeShape } from '../../hooks/useClaims'
import { describeNode } from '../../lib/claimLabel'
import { layoutFlowchart } from '../../lib/flowchart'
import { ArgumentFlowchart } from './ArgumentFlowchart'
import { ArgumentSunburst } from './ArgumentSunburst'

type MapView = 'flowchart' | 'sunburst'
const VIEWS: { id: MapView; label: string }[] = [
  { id: 'flowchart', label: 'Flowchart' },
  { id: 'sunburst', label: 'Sunburst' },
]

interface ArgumentMapProps {
  communityId: string
  /** A slice or box was picked: open that claim in the argument. */
  onOpen: (id: string) => void
}

/**
 * The whole argument at a glance, at the top of the page on every tab. One
 * view at a time, chosen with tabs: the flowchart (default) or the sunburst,
 * each drawn whole at the full width. Pointing at an argument names it in the
 * line underneath. The claim marked as open is ?claim= when set, otherwise the
 * root. Loading, failed and loaded stay three separate states, as in
 * ArgumentTree.
 */
export function ArgumentMap({ communityId, onOpen }: ArgumentMapProps) {
  const { claimId } = useFocusedClaim()
  const shapeQuery = useTreeShape(communityId)
  const rootQuery = useRootClaim(claimId ? undefined : communityId)
  const focusedId = claimId ?? rootQuery.data?.node.claim.id ?? ''
  const [active, setActive] = useState<ShapeNode | null>(null)
  const [view, setView] = useState<MapView>('flowchart')

  const data = shapeQuery.data
  const nodes = data?.nodes ?? []
  const focused = nodes.find((n) => n.id === focusedId) ?? null
  const shown = active ?? focused
  const cut = data ? data.meta.truncated || data.meta.completeThroughDepth === null : false
  // Both drawings skip the same nodes (a missing parent, or a cycle).
  const unplaced = data ? layoutFlowchart(nodes).unplaced : 0
  const levels = nodes.reduce((m, n) => Math.max(m, n.depth), 0)

  return (
    <section
      data-band="argument-map"
      aria-labelledby="argument-map-heading"
      className="rounded-xl border border-border-light bg-surface-card p-4 shadow-sm"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="argument-map-heading" className="text-base font-semibold text-text-body">
          Argument map
        </h2>
        <p className="text-xs text-text-muted">Point at an argument to read it; select it to open it.</p>
      </div>

      <div role="tablist" aria-label="How to show the map" className="mb-4 flex gap-5 border-b border-border-light">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            id={`map-tab-${v.id}`}
            aria-selected={view === v.id}
            aria-controls="map-view-panel"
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
              document.getElementById(`map-tab-${next.id}`)?.focus()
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

      {shapeQuery.isError ? (
        <p data-testid="tree-minimap-error" role="alert" className="text-sm text-text-secondary">
          The map of this argument could not be loaded.{' '}
          <code className="text-text-muted">{shapeQuery.error.message}</code>
        </p>
      ) : !data ? (
        <div aria-busy="true" aria-label="Loading the map" className="h-48 animate-pulse rounded-lg bg-surface-hover" />
      ) : nodes.length === 0 ? (
        <p className="text-sm text-text-muted">Nobody has argued about this yet.</p>
      ) : (
        <>
          <div role="tabpanel" id="map-view-panel" aria-labelledby={`map-tab-${view}`}>
            {view === 'flowchart' ? (
              <ArgumentFlowchart
                shape={nodes}
                focusedId={focusedId}
                activeId={active?.id ?? null}
                onActive={setActive}
                onOpen={onOpen}
              />
            ) : (
              <ArgumentSunburst
                shape={nodes}
                focusedId={focusedId}
                activeId={active?.id ?? null}
                onActive={setActive}
                onOpen={onOpen}
              />
            )}
          </div>

          {/* One legend for both views, so switching keeps the band one size. */}
          <div aria-hidden="true" className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="grid h-3.5 w-3.5 place-items-center rounded-sm bg-claim-supports text-[10px] font-bold leading-none text-text-body dark:text-black">+</span>
              Supports
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="grid h-3.5 w-3.5 place-items-center rounded-sm border border-dashed border-text-body bg-claim-opposes text-[10px] font-bold leading-none text-text-body dark:border-black dark:text-black">−</span>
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
              {unplaced} {unplaced === 1 ? 'argument is' : 'arguments are'} not drawn: {unplaced === 1 ? 'it answers' : 'they answer'} one this map does not include.
            </p>
          )}
          {cut && (
            <p className="mt-2 text-xs text-text-muted">
              {data.meta.completeThroughDepth === null
                ? 'This map is incomplete at every level.'
                : `This map is cut off below level ${data.meta.completeThroughDepth}: some arguments there are not drawn.`}
            </p>
          )}
        </>
      )}
    </section>
  )
}
