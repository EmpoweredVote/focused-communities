import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router'
import { useCommunityBySlug } from '../hooks/useCommunityBySlug'
import { useSeasonList, useSeasonView } from '../hooks/useSeasons'
import { useLadderDirection } from '../hooks/useLadderDirection'
import { useMyPosition } from '../hooks/useMyPosition'
import { useAuth } from '../context/auth'
import { session } from '../lib/session'
import type { Chair } from '../types'
import { useThreads } from '../hooks/useThreads'
import { StanceCard } from '../components/StanceCard'
import { SeasonSelector } from '../components/SeasonSelector'
import { SeasonNotes, SeasonFallbackNotice } from '../components/SeasonNotes'
import { StanceCardSkeleton, ThreadListItemSkeleton } from '../components/SkeletonCard'
import { BackNav } from '../components/BackNav'
import { ThreadListItem } from '../components/ThreadListItem'
import { ThreadCreateForm } from '../components/ThreadCreateForm'
import { Header } from '../components/Header'
import { ArgumentTree } from '../components/claims/ArgumentTree'
import { ArgumentMap } from '../components/claims/ArgumentMap'

type TabId = 'positions' | 'arguments' | 'discussion'
const TABS: { id: TabId; label: string }[] = [
  { id: 'arguments', label: 'Arguments' },
  { id: 'positions', label: 'Positions' },
  { id: 'discussion', label: 'Discussion' },
]
const TAB_IDS = TABS.map((t) => t.id)


export default function CommunityHubPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const [sort, setSort] = useState<'active' | 'newest'>('active')

  const { data: community, isLoading: communityLoading, isError: communityError } = useCommunityBySlug(slug)

  // If the slug was renamed, the API returns the canonical slug. Silently
  // correct the URL so bookmarks and shared links self-heal going forward.
  useEffect(() => {
    if (community && slug && community.slug !== slug) {
      // Keep the query string and hash: ?season= is what makes a shared link worth sharing.
      navigate(`/communities/${community.slug}${location.search}${location.hash}`, { replace: true })
    }
  }, [community, slug, navigate, location.search, location.hash])

  // Bands 1 and 2 are season-scoped. The chosen season lives in ?season= so a
  // link shows the same wording; an absent or unparseable value means "default".
  const [searchParams, setSearchParams] = useSearchParams()
  const seasonList = useSeasonList(community?.id)
  const defaultSeason = seasonList.data?.defaultSeason ?? null
  const rawSeason = searchParams.get('season')
  const requestedSeason =
    rawSeason !== null && /^\d+$/.test(rawSeason) && Number(rawSeason) >= 1
      ? Number(rawSeason)
      : null
  // A present-but-unusable value (abc, -1, 0, 1.5) gets the same notice as an unknown season the API
  // falls back from. A bare "?season=" is treated as absent.
  const seasonParamRejected = rawSeason !== null && rawSeason !== '' && requestedSeason === null
  const noSeasons = seasonList.isSuccess && defaultSeason === null
  const selectedSeason = noSeasons ? undefined : (requestedSeason ?? defaultSeason ?? undefined)

  const seasonView = useSeasonView(community?.id, selectedSeason)
  const view = seasonView.data
  // Which end of the ladder is on top is random per visit; the order itself is never shuffled.
  const { flipped: isInverted, changed: directionChanged, toggle: toggleDirection } = useLadderDirection(view?.chairs.length ?? 0)
  // With keepPreviousData, view is the previous season while the next loads.
  const seasonStale = seasonView.isPlaceholderData
  const seasonsLoading =
    seasonList.isPending || (selectedSeason !== undefined && seasonView.isPending)

  // ?tab= picks the tab, so a link to the discussion opens on it. Arguments is
  // the default and is left out of the URL (a ?claim= link lands there too).
  const rawTab = searchParams.get('tab')
  const tab: TabId = TAB_IDS.includes(rawTab as TabId) ? (rawTab as TabId) : 'arguments'
  function changeTab(next: TabId) {
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        if (next === 'arguments') p.delete('tab')
        else p.set('tab', next)
        return p
      },
      { replace: true },
    )
  }
  // A slice or box picked on the map opens that claim in the argument. One
  // write for both parameters: two back-to-back setSearchParams calls can drop one.
  // `replace: true` for the same reason useFocusedClaim.focusClaim uses it —
  // Back should leave the community, not undo one of twenty zoom steps.
  function openFromMap(id: string) {
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        p.set('claim', id)
        p.delete('tab')
        return p
      },
      { replace: true },
    )
    // After the tab switch renders, bring the argument into view if it is
    // off screen (the map is above it, so it usually starts below the fold).
    window.setTimeout(() => {
      const panel = document.getElementById('panel-arguments')
      if (!panel) return
      const top = panel.getBoundingClientRect().top
      if (top < 0 || top > window.innerHeight * 0.6) {
        panel.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
      }
    }, 0)
  }

  function changeSeason(n: number) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('season', String(n))
        return next
      },
      { replace: true },
    )
  }

  // Keys come from the chair, not its position, so an expanded card follows its
  // chair when Invert reorders the list. Repeated texts get an occurrence suffix.
  const seen = new Map<string, number>()
  function chairKey(text: string): string {
    const n = seen.get(text) ?? 0
    seen.set(text, n + 1)
    return `${view?.season.number}|${text}|${n}`
  }

  // Ladder order is array order; never derive or show a 1-5 number.
  const displayedChairs: Chair[] = view
    ? (isInverted ? [...view.chairs].reverse() : view.chairs)
    : []

  const myPosition = useMyPosition(view?.season.number, view?.chairs.map((c) => c.text) ?? [])
  const { auth, signIn } = useAuth()
  // The auth state cannot tell a signed-out visitor from an Inform account, so
  // the invitation is gated on the token, which only a signed-in reader has.
  // The token lives in memory only (src/lib/session.ts, audit F6-04).
  const signedOut = auth.state === 'inform' && !session.get()

  // Switching away from a season that had no chairs leaves nothing to dim, so the band shows
  // the skeleton rather than describing the season being left behind.
  const chairsLoading = seasonsLoading || (seasonStale && displayedChairs.length === 0)
  // Never show the error block above chairs that rendered (e.g. list failed but ?season=N detail
  // loaded), nor above the skeleton while the detail request is still in flight.
  const seasonsError =
    (seasonList.isError || (selectedSeason !== undefined && seasonView.isError)) &&
    !seasonsLoading &&
    displayedChairs.length === 0
  const emptySeason =
    !chairsLoading && !noSeasons && !seasonsError && view !== undefined && view.chairs.length === 0

  const {
    threads,
    isLoading: threadsLoading,
    isError: threadsError,
    refetch: refetchThreads,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useThreads(community?.id, sort)

  if (communityLoading) {
    return (
      <>
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="h-4 bg-surface-hover rounded w-24 mb-6 animate-pulse" />
          <div className="h-8 bg-surface-hover rounded w-64 mb-2 animate-pulse" />
          <div className="h-4 bg-surface-hover rounded w-full mb-8 animate-pulse" />
          <div className="flex flex-col gap-3 max-w-2xl">
            {Array.from({ length: 5 }).map((_, i) => <StanceCardSkeleton key={i} />)}
          </div>
        </div>
      </>
    )
  }

  if (communityError || !community) {
    return (
      <>
        <Header />
        <div className="max-w-2xl mx-auto px-4 py-8">
          <BackNav to="/communities" label="Communities" />
          <p className="text-text-secondary">Community not found.</p>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="max-w-4xl lg:max-w-6xl mx-auto px-4 py-8">
        <BackNav to="/communities" label="Communities" />

        {/* Two columns on desktop: the map, the question and the tabs on the
            left; the season's notes on the right, in view while scrolling. */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-x-10">
        <div className="lg:col-start-1 lg:row-start-1">
        {/* The argument map, at the top of the page on every tab, as Kialo
            puts it: the whole argument stays in reach whatever the reader is
            doing below. */}
        <div className="mb-8">
          <ArgumentMap communityId={community.id} onOpen={openFromMap} />
        </div>

        {/* Topic header. The season's question is the page's heading, labelled
            with the topic's name; with no question to show, the topic's name
            is the heading. A fallback notice comes before the question, so the
            reader knows which season's question they are reading. */}
        <div className="mb-8">
          {view || seasonsLoading ? (
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-text-muted">{community.name}</p>
          ) : null}
          {view && (
            <div className="mb-3 max-w-2xl empty:hidden">
              <SeasonFallbackNotice view={seasonParamRejected ? { ...view, isFallback: true } : view} />
            </div>
          )}
          {view ? (
            <h1
              aria-busy={seasonStale}
              className={`mb-3 text-2xl font-bold leading-snug text-text-body transition-opacity sm:text-3xl ${seasonStale ? 'opacity-50' : ''}`}
            >
              {view.questionText}
            </h1>
          ) : seasonsLoading ? (
            <div className="mb-3 h-8 w-3/4 animate-pulse rounded bg-surface-hover" />
          ) : (
            <h1 className="text-2xl font-bold text-text-body mb-2">{community.name}</h1>
          )}
          <p className="text-text-secondary leading-relaxed">{community.description}</p>

          {noSeasons && (
            <p className="mt-6 text-text-muted text-sm">
              This topic has no published question yet.
            </p>
          )}
          {/* Band 1: which season's question this is */}
          {seasonList.data && (
            <div className="mt-6 max-w-2xl">
              <SeasonSelector
                seasons={seasonList.data.seasons}
                value={(view && !seasonStale ? view.season.number : selectedSeason) ?? -1}
                onChange={changeSeason}
              />
            </div>
          )}
        </div>
        </div>

        {/* The season's patch notes: beside the page on desktop, one collapsed
            line under the question on mobile. */}
        {view && (
          <aside
            aria-busy={seasonStale}
            className={`mb-8 max-w-2xl lg:max-w-none lg:mb-0 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-start lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto transition-opacity ${seasonStale ? 'opacity-50' : ''}`}
          >
            <SeasonNotes
              view={view}
              seasons={seasonList.data?.seasons}
              onSelectSeason={changeSeason}
              defaultSeason={defaultSeason}
            />
          </aside>
        )}

        <div className="lg:col-start-1 lg:row-start-2">
        {/* Above the tabs, not inside the Positions panel. The seasons call
            feeds the question, the notes and the positions alike, so when it
            fails the reader must be told wherever they are standing — inside a
            panel that starts hidden, the failure and its retry were invisible
            on the tab the page opens on. */}
        {seasonsError && (
          <div role="alert" className="mb-6 text-center py-6">
            <p className="text-text-secondary mb-3">Failed to load positions</p>
            <button
              onClick={() => {
                if (seasonList.isError) seasonList.refetch()
                else seasonView.refetch()
              }}
              className="px-4 py-2 text-sm bg-ev-coral text-white rounded-lg hover:bg-ev-coral-hover transition-colors"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Positions, the argument, the discussion and the map as tabs:
            stacked they made the page very long. Every panel stays mounted
            and the inactive ones are hidden, so a half-written argument or
            thread survives a tab switch. */}
        <div
          role="tablist"
          aria-label="Explore this topic"
          className="mb-6 flex gap-6 border-b border-border-light"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => changeTab(t.id)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
                e.preventDefault()
                const i = TABS.findIndex((x) => x.id === tab)
                const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length]
                changeTab(next.id)
                document.getElementById(`tab-${next.id}`)?.focus()
              }}
              className={`-mb-px border-b-2 px-1 pb-3 text-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                tab === t.id
                  ? 'border-text-primary text-text-primary'
                  : 'border-transparent text-text-secondary hover:text-text-body'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Band 2: the season's chairs */}
        <div role="tabpanel" id="panel-positions" aria-labelledby="tab-positions" hidden={tab !== 'positions'} className="mb-10">
          <div className="flex items-center justify-between mb-4">
            {/* The tab names this panel on screen; the heading keeps it in the outline. */}
            <h2 className="sr-only">Positions</h2>
            <span />
            {displayedChairs.length > 1 && (
              <button
                aria-pressed={directionChanged}
                onClick={toggleDirection}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border rounded-lg transition-colors ${
                  directionChanged
                    ? 'bg-ev-teal text-white border-ev-teal'
                    : 'text-text-secondary border-border-light hover:bg-surface-hover'
                }`}
                title={directionChanged ? 'Restore the order shown' : 'Flip the order'}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M2.24 6.8a.75.75 0 0 0 1.06-.04l1.95-2.1v8.59a.75.75 0 0 0 1.5 0V4.66l1.95 2.1a.75.75 0 1 0 1.1-1.02L6.35 3.18a.75.75 0 0 0-1.1 0L2.28 5.74a.75.75 0 0 0-.04 1.06Zm10.5 6.4a.75.75 0 0 0-1.06.04l-1.95 2.1V6.75a.75.75 0 0 0-1.5 0v8.59l-1.95-2.1a.75.75 0 1 0-1.1 1.02l2.96 3.18a.75.75 0 0 0 1.1 0l2.96-3.18a.75.75 0 0 0 .04-1.06Z" clipRule="evenodd" />
                </svg>
                Invert
              </button>
            )}
          </div>

          {chairsLoading && (
            <div className="flex flex-col gap-3 max-w-2xl">
              {Array.from({ length: 5 }).map((_, i) => <StanceCardSkeleton key={i} />)}
            </div>
          )}

          {noSeasons && (
            <p className="text-text-muted text-sm">No positions have been published for this topic yet.</p>
          )}

          {emptySeason && (
            <p className="text-text-muted text-sm">No positions were recorded for this season.</p>
          )}

          {/* Notes above the scale start where the cards do: past the 1.75rem dot
              column and its 0.75rem gap, and end where the cards end. */}
          {displayedChairs.length > 0 && myPosition.kind === 'known' && (
            <div className="mb-4 ml-10 max-w-[calc(42rem-2.5rem)] rounded-lg border border-border-light bg-surface-card px-4 py-3 text-sm">
              {myPosition.counts ? (
                <p className="text-text-body">
                  Your position counts toward this community. Changing it here also updates your compass.
                </p>
              ) : (
                <p className="text-text-body">
                  Your position is saved for you only. It doesn't count toward this community until you
                  connect your account.
                </p>
              )}
              <p className="mt-1 text-text-muted">
                Tap a dot, or open a position, to change yours.
                {myPosition.demo && ' Demo account: changes are not saved.'}
              </p>
            </div>
          )}
          {displayedChairs.length > 0 && myPosition.kind === 'none' && signedOut && (
            <p className="mb-4 ml-10 max-w-[calc(42rem-2.5rem)] text-sm text-text-muted">
              <button
                type="button"
                onClick={() => signIn()}
                // Same control and token as the argument map's sign-in link.
                className="cursor-pointer border-none bg-transparent p-0 font-medium text-link underline hover:text-link-hover"
              >
                Sign in
              </button>{' '}
              to see where your compass puts you on this scale.
            </p>
          )}

          {displayedChairs.length > 0 && (
            // The five positions are the five notches on this topic's compass,
            // so they hang on one line. Dots carry no number: order is the scale.
            <ol
              aria-busy={seasonStale}
              aria-label="Positions, in compass order"
              className={`flex flex-col gap-3 max-w-2xl transition-opacity ${seasonStale ? 'opacity-50' : ''}`}
            >
              {displayedChairs.map((stance, i) => {
                const mine = myPosition.kind === 'known' && myPosition.chairText === stance.text
                const choose =
                  myPosition.kind === 'known' ? () => myPosition.choose(stance.text) : undefined
                const label = stance.text.charAt(0).toUpperCase() + stance.text.slice(1)
                return (
                  <li key={chairKey(stance.text)} className="relative flex items-start gap-3">
                    {/* The scale line: into this dot from above, and on to the next one. */}
                    {i > 0 && (
                      <span aria-hidden="true" className="absolute left-[13px] top-0 h-7 w-0.5 bg-border-medium" />
                    )}
                    {i < displayedChairs.length - 1 && (
                      <span aria-hidden="true" className="absolute left-[13px] top-7 -bottom-3 w-0.5 bg-border-medium" />
                    )}
                    {choose ? (
                      <button
                        type="button"
                        aria-pressed={mine}
                        aria-label={mine ? `Your position: ${label}` : `Select position: ${label}`}
                        onClick={choose}
                        className="group relative mt-3.5 grid h-7 w-7 flex-shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                      >
                        <span
                          className={
                            mine
                              ? 'h-4 w-4 rounded-full bg-text-primary ring-4 ring-text-primary/25'
                              : 'h-3 w-3 rounded-full border-2 border-border-medium bg-surface-primary group-hover:border-ev-teal dark:group-hover:border-ev-teal-light'
                          }
                        />
                      </button>
                    ) : (
                      <span aria-hidden="true" className="relative mt-3.5 grid h-7 w-7 flex-shrink-0 place-items-center">
                        <span className="h-3 w-3 rounded-full border-2 border-border-medium bg-surface-primary" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <StanceCard stance={stance} isHighlighted={mine} onChoose={choose} />
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </div>

        {/* Reserved for a later milestone and deliberately empty (R100): a
            placeholder badge would be invented data on a production page, and
            a <section> with no accessible name and no children announces
            nothing, which is the correct amount for a reservation. */}
        <section data-slot="badges" />

        {/* Band 3: the argument */}
        <div role="tabpanel" id="panel-arguments" aria-labelledby="tab-arguments" hidden={tab !== 'arguments'}>
          <ArgumentTree communityId={community.id} showMap={false} />
        </div>

        <div role="tabpanel" id="panel-discussion" aria-labelledby="tab-discussion" hidden={tab !== 'discussion'}>
          <div className="flex items-center justify-between mb-4">
            {/* The tab names this panel on screen; the heading keeps it in the outline. */}
            <h2 className="sr-only">Discussion</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setSort('active')}
                className={`text-sm px-3 py-1 rounded-full transition-colors ${
                  sort === 'active'
                    ? 'bg-ev-teal text-white'
                    : 'text-text-secondary hover:text-text-body'
                }`}
              >
                Most Active
              </button>
              <button
                onClick={() => setSort('newest')}
                className={`text-sm px-3 py-1 rounded-full transition-colors ${
                  sort === 'newest'
                    ? 'bg-ev-teal text-white'
                    : 'text-text-secondary hover:text-text-body'
                }`}
              >
                Newest
              </button>
            </div>
          </div>

          {threadsLoading && (
            <div>
              {Array.from({ length: 4 }).map((_, i) => <ThreadListItemSkeleton key={i} />)}
            </div>
          )}

          {threadsError && (
            <div className="text-center py-6">
              <p className="text-text-secondary mb-3">Failed to load threads</p>
              <button
                onClick={() => refetchThreads()}
                className="px-4 py-2 text-sm bg-ev-coral text-white rounded-lg hover:bg-ev-coral-hover transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {!threadsLoading && !threadsError && threads.length === 0 && (
            <div className="py-4">
              <p className="text-text-muted text-sm mb-2">No threads yet. Be the first to start a discussion.</p>
            </div>
          )}

          {threads.length > 0 && (
            <div className="border border-border-light rounded-lg overflow-hidden divide-y divide-border-light shadow-sm">
              {threads.map(thread => (
                <ThreadListItem
                  key={thread.id}
                  thread={thread}
                  communitySlug={slug!}
                />
              ))}
            </div>
          )}

          {hasNextPage && (
            <div className="mt-4 text-center">
              <button
                onClick={() => fetchNextPage()}
                disabled={!hasNextPage || isFetchingNextPage}
                className="px-6 py-2 text-sm border border-border-medium rounded-lg hover:bg-surface-hover disabled:opacity-50 transition-colors"
              >
                {isFetchingNextPage ? 'Loading...' : 'Load more threads'}
              </button>
            </div>
          )}

          {/* Thread create form — auth gate handles unauthenticated state */}
          <div className="mt-8 pt-8 border-t border-border-light">
            <h3 className="text-base font-semibold text-text-body mb-4">Start a New Thread</h3>
            <ThreadCreateForm communityId={community.id} communitySlug={slug!} />
          </div>
        </div>
        </div>
        </div>
      </div>
    </>
  )
}
