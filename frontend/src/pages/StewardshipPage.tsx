import { useSearchParams } from 'react-router'
import { Header } from '../components/Header'
import { BackNav } from '../components/BackNav'
import { TopicTabs } from '../components/TopicTabs'
import { TOPIC_TABS, type TopicTabId } from '../lib/topicTabs'
import { ArgumentMapView } from '../components/claims/ArgumentMapView'
import { ClaimStack } from '../components/claims/ClaimStack'
import { ClaimColumns, type ColumnFeed } from '../components/claims/ClaimColumns'
import { FocusedClaim } from '../components/claims/FocusedClaim'
import {
  stewardshipClaims,
  STEWARDSHIP_PROPOSITION_ID,
  STEWARDSHIP_QUESTION,
} from '../content/stewardshipArgument'
import { buildStewardshipShape, claimIndex, pathTo, repliesTo, toClaim } from '../lib/stewardshipShape'
import type { ClaimSide } from '../types'

const TAB_IDS = TOPIC_TABS.map((t) => t.id)

/**
 * Pay for Power: the site's own argument, laid out as a community's topic page.
 *
 * Same header (the name as the label, the question as the heading), the same
 * three tabs, and on Arguments the same map band above the same argument: the
 * trail of claims, the claim in focus, and its supporting and opposing
 * columns. It is built from the components a community page uses, fed from
 * `src/content/` rather than fetched, so the two cannot drift apart.
 *
 * What differs is only what this argument has. Nobody can add to it or rate
 * it (it is published whole by its author), and it has no positions or
 * discussion, so those panels say so rather than borrow anyone else's.
 *
 * `?claim=` and `?tab=` work as on a community page, so a view is linkable.
 * The claim ids here are editorial handles, not UUIDs, which is why this page
 * reads `?claim=` itself instead of through useFocusedClaim.
 */
export default function StewardshipPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { nodes, dropped } = buildStewardshipShape(stewardshipClaims)
  const byId = claimIndex(stewardshipClaims)

  const rawTab = searchParams.get('tab')
  const tab: TopicTabId = TAB_IDS.includes(rawTab as TopicTabId) ? (rawTab as TopicTabId) : 'arguments'
  const rawClaim = searchParams.get('claim')
  const focused =
    (rawClaim !== null && byId.get(rawClaim)) || byId.get(STEWARDSHIP_PROPOSITION_ID)!
  const atRoot = focused.id === STEWARDSHIP_PROPOSITION_ID

  // One write per change, replaced rather than pushed: Back leaves the page
  // instead of walking back through every claim opened, as on a community.
  function update(edit: (p: URLSearchParams) => void) {
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        edit(p)
        return p
      },
      { replace: true },
    )
  }
  function changeTab(next: TopicTabId) {
    update((p) => (next === 'arguments' ? p.delete('tab') : p.set('tab', next)))
  }
  function focusClaim(id: string) {
    update((p) => (id === STEWARDSHIP_PROPOSITION_ID ? p.delete('claim') : p.set('claim', id)))
  }
  // From the map: open the claim and bring the argument into view, which sits
  // below the map and so usually starts below the fold.
  function openFromMap(id: string) {
    focusClaim(id)
    window.setTimeout(() => {
      const tree = document.getElementById('argument-tree')
      if (!tree) return
      const top = tree.getBoundingClientRect().top
      if (top < 0 || top > window.innerHeight * 0.6) {
        tree.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }, 50)
  }

  const trail = pathTo(stewardshipClaims, focused.id)
    .slice(0, -1)
    .map((c) => ({ id: c.id, body: c.body, side: c.side }))
  const replies = repliesTo(stewardshipClaims, focused.id).map((c) => toClaim(stewardshipClaims, c))
  const levels = nodes.reduce((m, n) => Math.max(m, n.depth), 0)

  // The whole argument is here, so every column is complete: no more pages,
  // nothing to fetch, nothing that can fail.
  function feed(side: ClaimSide): ColumnFeed {
    const claims = replies.filter((c) => c.side === side)
    return {
      claims,
      total: claims.length,
      hasMore: false,
      isFetching: false,
      error: null,
      requestPath: null,
      onShowMore: () => {},
    }
  }

  return (
    <>
      <Header />
      <div className="max-w-4xl lg:max-w-6xl mx-auto px-4 py-8">
        <BackNav to="/communities" label="Communities" />

        {/* Topic header, as on a community: the name as the label, the
            question as the page's heading, then what it is about. */}
        <div className="mb-8">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-muted">Pay for Power</p>
          <h1 className="mb-3 text-2xl font-bold leading-snug text-text-body sm:text-3xl">
            {STEWARDSHIP_QUESTION}
          </h1>
          <p className="text-text-secondary leading-relaxed">
            Every community here will one day hold a map like this. Ours is the question we have not
            settled about ourselves: whether Empowered Vote should be allowed to sell anything at all.
            It is published whole, with the case against it drawn the same size as the case for,
            because that is what the map is for.
          </p>
          <p className="mt-3 text-sm text-text-muted">Empowered Stewardship · written by Chris Andrews</p>
        </div>

        <TopicTabs tab={tab} onChange={changeTab} />

        <div role="tabpanel" id="panel-arguments" aria-labelledby="tab-arguments" hidden={tab !== 'arguments'}>
          <div className="mb-8">
            <section
              data-band="argument-map"
              aria-label="Argument map"
              className="rounded-xl border border-border-light bg-surface-card p-4 shadow-sm"
            >
              <ArgumentMapView
                nodes={nodes}
                focusedId={focused.id}
                onOpen={openFromMap}
                unplaced={dropped.length}
              />
            </section>
          </div>

          <section id="argument-tree" data-band="arguments" aria-labelledby="stewardship-arguments" className="mb-10">
            <h2 id="stewardship-arguments" className="sr-only">
              Arguments
            </h2>

            {!atRoot && (
              <button
                type="button"
                onClick={() => focusClaim(STEWARDSHIP_PROPOSITION_ID)}
                className="mb-3 inline-flex items-center gap-1 rounded text-sm font-medium text-link transition-colors hover:text-link-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                  <path fillRule="evenodd" d="M17 10a.75.75 0 0 1-.75.75H5.61l3.97 3.97a.75.75 0 1 1-1.06 1.06l-5.25-5.25a.75.75 0 0 1 0-1.06l5.25-5.25a.75.75 0 1 1 1.06 1.06L5.61 9.25h10.64A.75.75 0 0 1 17 10Z" clipRule="evenodd" />
                </svg>
                Back to the top of this argument
              </button>
            )}

            <ClaimStack trail={trail} onJump={focusClaim} />
            <FocusedClaim
              claim={toClaim(stewardshipClaims, focused)}
              depth={trail.length}
              stats={dropped.length === 0 ? { arguments: nodes.length - 1, levels } : null}
            />

            {/* Where a community says who may rate and add, this says why
                nobody can: the argument is its author's, published whole. */}
            <p className="mt-3 text-sm text-text-secondary">
              This argument is published whole by its author, so it takes no new arguments or ratings.
            </p>

            {replies.length === 0 && (
              <p className="mt-4 text-sm text-text-muted">Nobody has answered this claim yet.</p>
            )}

            <div className="mt-4">
              <ClaimColumns supports={feed('supports')} opposes={feed('opposes')} onOpen={focusClaim} />
            </div>
          </section>
        </div>

        <div role="tabpanel" id="panel-positions" aria-labelledby="tab-positions" hidden={tab !== 'positions'} className="mb-10">
          <h2 className="sr-only">Positions</h2>
          <p className="text-text-muted text-sm">This argument has no positions to take yet.</p>
        </div>

        <div role="tabpanel" id="panel-discussion" aria-labelledby="tab-discussion" hidden={tab !== 'discussion'}>
          <h2 className="sr-only">Discussion</h2>
          <p className="text-text-muted text-sm">There is no discussion of this argument yet.</p>
        </div>
      </div>
    </>
  )
}
