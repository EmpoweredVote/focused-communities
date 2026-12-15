import { useFocusedClaim } from '../../hooks/useFocusedClaim'
import { useRootClaim, useTreeShape } from '../../hooks/useClaims'
import { layoutFlowchart } from '../../lib/flowchart'
import { ArgumentMapView } from './ArgumentMapView'

interface ArgumentMapProps {
  communityId: string
  /** A slice or box was picked: open that claim in the argument. */
  onOpen: (id: string) => void
}

/**
 * The whole argument at a glance, at the top of the page on every tab.
 *
 * This component fetches; `ArgumentMapView` draws. The split is so that the
 * site's own published argument, which is held in `src/content/` and has no
 * route to fetch from, is drawn by the same map as a community's rather than
 * by a second one built for one page.
 *
 * The claim marked as open is ?claim= when set, otherwise the root. Loading,
 * failed and loaded stay three separate states, as in ArgumentTree.
 */
export function ArgumentMap({ communityId, onOpen }: ArgumentMapProps) {
  const { claimId } = useFocusedClaim()
  const shapeQuery = useTreeShape(communityId)
  const rootQuery = useRootClaim(claimId ? undefined : communityId)
  const focusedId = claimId ?? rootQuery.data?.node.claim.id ?? ''

  const data = shapeQuery.data
  const nodes = data?.nodes ?? []
  const cut = data ? data.meta.truncated || data.meta.completeThroughDepth === null : false
  // Both drawings skip the same nodes (a missing parent, or a cycle).
  const unplaced = data ? layoutFlowchart(nodes).unplaced : 0

  return (
    <section
      data-band="argument-map"
      aria-label="Argument map"
      className="rounded-xl border border-border-light bg-surface-card p-4 shadow-sm"
    >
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
        <ArgumentMapView
          nodes={nodes}
          focusedId={focusedId}
          onOpen={onOpen}
          unplaced={unplaced}
          cut={cut}
          completeThroughDepth={data.meta.completeThroughDepth}
        />
      )}
    </section>
  )
}
