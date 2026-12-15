import { useState } from 'react'
import { Link } from 'react-router'
import { Header } from '../components/Header'
import { ArgumentMapView } from '../components/claims/ArgumentMapView'
import {
  stewardshipClaims,
  STEWARDSHIP_PROPOSITION_ID,
  STEWARDSHIP_QUESTION,
} from '../content/stewardshipArgument'
import { buildStewardshipShape, claimIndex, pathTo, repliesTo } from '../lib/stewardshipShape'

/**
 * Pay for Power: the site's own argument, drawn by the site's own map.
 *
 * Production's communities each hold a bare proposition and nothing under it,
 * so every argument map on the site renders and holds nothing. This page is
 * the one place the map can be seen doing its job, which is why it uses
 * `ArgumentMapView` — the same flowchart and sunburst a community page draws —
 * rather than anything built for this page alone.
 *
 * The drawings carry no words by design: a box is a shape, and the claim it
 * stands for is read underneath. That is fine on a community page, where the
 * map is a band above the argument itself. Here there is no argument band to
 * fall back on, so the reader below the map is the page's other half: pick a
 * box and it shows that claim in full, the chain of claims it answers, and
 * what answers it.
 */
export default function StewardshipPage() {
  const { nodes, dropped } = buildStewardshipShape(stewardshipClaims)
  const byId = claimIndex(stewardshipClaims)
  const [focusedId, setFocusedId] = useState(STEWARDSHIP_PROPOSITION_ID)

  const focused = byId.get(focusedId) ?? byId.get(STEWARDSHIP_PROPOSITION_ID) ?? null
  const trail = focused ? pathTo(stewardshipClaims, focused.id) : []
  const replies = focused ? repliesTo(stewardshipClaims, focused.id) : []
  const levels = nodes.reduce((m, n) => Math.max(m, n.depth), 0)

  return (
    <>
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">
        <Link
          to="/communities"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-link hover:text-link-hover focus:outline-none focus-visible:underline"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
            <path fillRule="evenodd" d="M17 10a.75.75 0 0 1-.75.75H5.612l4.158 3.96a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.08l5.5-5.25a.75.75 0 1 1 1.04 1.08L5.612 9.25H16.25A.75.75 0 0 1 17 10Z" clipRule="evenodd" />
          </svg>
          Back to all topics
        </Link>

        <h1 className="mt-3 text-2xl font-extrabold text-text-body md:text-3xl">Pay for Power</h1>
        <p className="mt-2 flex max-w-3xl gap-2.5">
          <span className="mt-1 w-1 flex-shrink-0 self-stretch rounded-full bg-ev-yellow" aria-hidden="true" />
          <span className="text-[15px] leading-snug text-text-body md:text-base">{STEWARDSHIP_QUESTION}</span>
        </p>
        <p className="mt-3 text-sm text-text-muted">
          Empowered Stewardship · written by Chris Andrews · {stewardshipClaims.length} claims ·{' '}
          {levels} {levels === 1 ? 'level' : 'levels'} of reply
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <section
            data-band="argument-map"
            aria-label="Argument map"
            className="min-w-0 rounded-xl border border-border-light bg-surface-card p-4 shadow-sm"
          >
            <ArgumentMapView
              nodes={nodes}
              focusedId={focusedId}
              onOpen={setFocusedId}
              size="page"
              unplaced={dropped.length}
              title="The whole argument"
            />
          </section>

          {/* Sticky so the claim you picked stays on screen while the
              flowchart, which is taller than the window, scrolls past it. */}
          <aside
            aria-live="polite"
            aria-label="The claim you picked"
            className="min-w-0 lg:sticky lg:top-24"
          >
            {focused ? (
              <div className="rounded-xl border border-border-light bg-surface-card p-5 shadow-sm">
                {trail.length > 1 && (
                  <nav aria-label="What this answers" className="mb-3 border-b border-border-light pb-3">
                    <ol className="flex flex-col gap-1">
                      {trail.slice(0, -1).map((step) => (
                        <li key={step.id}>
                          <button
                            type="button"
                            onClick={() => setFocusedId(step.id)}
                            className="line-clamp-1 w-full text-left text-xs text-text-muted hover:text-text-body focus:outline-none focus-visible:underline"
                          >
                            {step.body}
                          </button>
                        </li>
                      ))}
                    </ol>
                  </nav>
                )}

                <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  {focused.side === null
                    ? 'The proposition'
                    : focused.side === 'supports'
                      ? 'Supporting argument'
                      : 'Opposing argument'}
                </p>
                <p className="mt-1.5 text-[15px] leading-relaxed text-text-body">{focused.body}</p>

                {replies.length > 0 ? (
                  <div className="mt-4 border-t border-border-light pt-4">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                      {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                    </p>
                    <ul className="flex flex-col gap-2">
                      {replies.map((reply) => (
                        <li key={reply.id}>
                          <button
                            type="button"
                            onClick={() => setFocusedId(reply.id)}
                            // Same left edge as ClaimCard: solid supporting,
                            // dashed opposing, so side never rests on colour.
                            className={`w-full rounded-lg border border-border-light border-l-[3px] bg-surface-primary px-3 py-2 text-left text-sm leading-snug text-text-body transition-colors hover:bg-surface-hover focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                              reply.side === 'supports'
                                ? 'border-l-claim-supports [border-left-style:solid]'
                                : 'border-l-claim-opposes [border-left-style:dashed]'
                            }`}
                          >
                            <span className="line-clamp-3">{reply.body}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-4 border-t border-border-light pt-4 text-sm text-text-muted">
                    Nobody has answered this one.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-text-muted">Pick a box on the map to read it.</p>
            )}
          </aside>
        </div>

        <section className="mt-10 max-w-3xl">
          <h2 className="text-lg font-bold text-text-body">Why this one</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-text-secondary">
            Every community here will one day hold a map like this. Ours is the question we have not
            settled about ourselves: whether Empowered Vote should be allowed to sell anything at
            all. It is published whole, with the case against it drawn the same size as the case
            for, because that is what the map is for.
          </p>
        </section>
      </main>
    </>
  )
}
