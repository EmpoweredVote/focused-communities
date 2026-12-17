import { useId, useState } from 'react'
import type { ChangeClass, SeasonSummary, SeasonView } from '../types'

interface SeasonNotesProps {
  view: SeasonView
}

// Patch-note labels. Each says what happened to the question's meaning, since
// a reader needs to tell a cosmetic rewording from a real change.
const CHANGE_LABEL: Record<Exclude<ChangeClass, null>, { title: string; detail: string }> = {
  editorial: {
    title: 'Editorial change',
    detail: 'Spelling, punctuation or style only. The meaning is unchanged.',
  },
  clarifying: {
    title: 'Clarifying change',
    detail: 'Reworded to be clearer. The question still asks the same thing.',
  },
  substantive: {
    title: 'Substantive change',
    detail: 'The meaning changed. This season asks something different from before.',
  },
}

// Shown above the question: the reader must learn this is not the season they
// asked for before reading the wording.
export function SeasonFallbackNotice({ view }: SeasonNotesProps) {
  if (!view.isFallback) return null
  return (
    <p
      data-testid="season-fallback"
      className="text-sm text-text-body bg-ev-yellow-light border border-ev-yellow rounded px-2 py-1"
    >
      The season you asked for is not available. You are reading {view.season.name} instead.
    </p>
  )
}

interface SeasonPanelProps extends SeasonNotesProps {
  /** The topic's published seasons. Lets the panel tell a new topic from a changed one. */
  seasons?: SeasonSummary[]
  /** Switches the page to another season, for the "earlier wording" and "back" links. */
  onSelectSeason?: (n: number) => void
  /** The season the topic shows by default. Reading any other one offers a way back to it. */
  defaultSeason?: number | null
}

/**
 * The season's patch notes, as a side panel.
 *
 * These notes explain how the page got here; they are not what a first-time
 * reader came for, so they sit beside the question and positions (desktop) or
 * collapse to one line under the question (mobile) instead of pushing the
 * positions down the screen.
 */
export function SeasonNotes({ view, seasons, onSelectSeason, defaultSeason }: SeasonPanelProps) {
  const [open, setOpen] = useState(false)
  const bodyId = useId()

  // Explicit non-empty checks: an empty string must not render a titled, empty block.
  const seasonNote = view.seasonNote?.trim() ? view.seasonNote : null
  const topicNote = view.topicNote?.trim() ? view.topicNote : null
  const rationale = view.rationale?.trim() ? view.rationale : null

  const current = view.season.number
  const earlier = (seasons ?? []).filter((s) => s.number < current)
  // A season with no earlier season in the topic's list is the topic's first:
  // nothing changed, so a change label would describe a change that never happened.
  const isFirstSeason = seasons !== undefined && seasons.length > 0 && earlier.length === 0

  const label = !isFirstSeason && view.changeClass ? CHANGE_LABEL[view.changeClass] : undefined
  const reworded = view.chairs.filter((c) => c.changeSince === 'reworded').length
  const carried = view.chairs.filter((c) => c.changeSince === 'carried').length

  // Reading a season other than the default one: say so, and offer the way back.
  const home =
    defaultSeason != null && defaultSeason !== current
      ? (seasons ?? []).find((s) => s.number === defaultSeason)
      : undefined

  const hasTopicPart = isFirstSeason || !!label || !!topicNote
  const hasPositionsPart = reworded + carried > 0
  // Every season, to move between them: the panel is the one season switcher.
  const allSeasons = [...(seasons ?? [])].sort((a, b) => b.number - a.number)
  const hasSwitcher = !!onSelectSeason && allSeasons.length > 1
  if (!home && !hasTopicPart && !hasPositionsPart && !seasonNote && !rationale && !hasSwitcher) return null

  return (
    <section
      aria-label="Season notes"
      className="border border-border-light bg-surface-card rounded-lg text-sm"
    >
      {/* Outside the collapsible body, so the way back shows on mobile too. */}
      {home && onSelectSeason && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5 border-b border-border-light bg-surface-hover rounded-t-lg">
          <span className="text-text-secondary">You are reading {view.season.name}.</span>
          <button
            type="button"
            onClick={() => onSelectSeason(home.number)}
            className="inline-flex items-center gap-1 text-ev-teal dark:text-ev-teal-light font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring rounded"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="w-4 h-4">
              <path fillRule="evenodd" d="M17 10a.75.75 0 0 1-.75.75H5.61l3.97 3.97a.75.75 0 1 1-1.06 1.06l-5.25-5.25a.75.75 0 0 1 0-1.06l5.25-5.25a.75.75 0 1 1 1.06 1.06L5.61 9.25h10.64A.75.75 0 0 1 17 10Z" clipRule="evenodd" />
            </svg>
            Back to {home.name}
          </button>
        </div>
      )}
      {/* Mobile: one line that opens the notes. */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
        className="lg:hidden w-full flex items-center justify-between gap-2 px-4 py-3 text-left font-semibold text-text-body rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        {isFirstSeason ? `About ${view.season.name}` : `What changed in ${view.season.name}`}
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
          className={`w-4 h-4 text-text-muted transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
        </svg>
      </button>

      {/* Desktop: always open, titled. */}
      <div className="hidden lg:flex items-center justify-between gap-2 px-4 pt-4">
        <h2 className="font-semibold text-text-body">About {view.season.name}</h2>
        {view.season.status === 'open' && (
          <span className="text-xs font-medium text-ev-teal dark:text-ev-teal-light border border-current rounded-full px-2 py-0.5">
            Current
          </span>
        )}
      </div>

      <div
        id={bodyId}
        className={`${open ? 'flex' : 'hidden'} lg:flex flex-col gap-4 px-4 pb-4 pt-1 lg:pt-3`}
      >
        {hasTopicPart && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-1.5">
              This topic
            </h3>
            {isFirstSeason && (
              <p className="text-text-body">
                <span className="font-semibold">New this season.</span> This is the topic's first
                published question.
              </p>
            )}
            {label && (
              <p className="text-text-body">
                <span className="font-semibold">{label.title}.</span> {label.detail}
              </p>
            )}
            {topicNote && (
              <p className="text-text-secondary leading-relaxed mt-1.5">{topicNote}</p>
            )}
          </div>
        )}

        {hasPositionsPart && (
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-1.5">
              Positions
            </h3>
            <p className="text-text-body">
              {[
                reworded > 0 && `${reworded} reworded`,
                carried > 0 && `${carried} carried over unchanged`,
              ]
                .filter(Boolean)
                .join(', ')}
              .
            </p>
          </div>
        )}

        {/* All seasons, newest first. The one being read is marked and is
            not a button; the rest open that season's wording. */}
        {hasSwitcher && onSelectSeason && (
          <nav aria-label="Seasons" className="border-t border-border-light pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-1.5">
              Seasons
            </h3>
            <ul className="flex flex-col gap-1">
              {allSeasons.map((s) => {
                const tag =
                  s.status === 'open' ? 'current' : s.status === 'closed' ? 'past wording' : s.status === 'draft' ? 'draft, not published' : null
                const text = (
                  <>
                    {s.name}
                    {tag && <span className="text-text-muted font-normal"> · {tag}</span>}
                  </>
                )
                return (
                  <li key={s.number}>
                    {s.number === current ? (
                      <span aria-current="true" className="block rounded px-2 py-1 font-semibold text-text-body bg-surface-hover">
                        {text}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectSeason(s.number)}
                        className="block w-full rounded px-2 py-1 text-left font-medium text-ev-teal dark:text-ev-teal-light hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                      >
                        {text}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </nav>
        )}

        {seasonNote && (
          <div className="border-t border-border-light pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-1.5">
              Across all topics
            </h3>
            <p className="text-text-secondary leading-relaxed">{seasonNote}</p>
          </div>
        )}

        {rationale && (
          <div className="border-t border-border-light pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted mb-1.5">
              Compass rationale (internal)
            </h3>
            <p className="text-text-secondary leading-relaxed">{rationale}</p>
          </div>
        )}
      </div>
    </section>
  )
}
