import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Header } from '../components/Header'
import { ArgumentIcicle } from '../components/claims/ArgumentIcicle'
import { stewardshipClaims, STEWARDSHIP_PROPOSITION_ID } from '../content/stewardshipArgument'
import { indexClaims } from '../lib/icicle'
import type { StewardshipClaim } from '../types'

/**
 * Empowered Stewardship: one argument, drawn.
 *
 * The page has a job beyond the argument itself — it is the only place on the
 * site where a visitor can see a full argument map, because production's
 * communities hold a bare proposition each and nothing under it. So it shows
 * the map twice: once at three claims, which is what anyone's map looks like
 * on the first day, and once at seventy-two, which is what it becomes.
 *
 * The argument is the author's own, about Empowered Vote and no one else. It
 * is content, not data: see src/content/stewardshipArgument.ts.
 */
export default function StewardshipPage() {
  const index = useMemo(() => indexClaims(stewardshipClaims), [])
  const [selected, setSelected] = useState<StewardshipClaim | null>(null)

  // The opening three: the proposition, the first case for it, the first
  // against. Derived rather than written out, so this illustration cannot
  // drift from the argument it is drawn from.
  const openingThree = ((): StewardshipClaim[] => {
    const root = index.byId.get(STEWARDSHIP_PROPOSITION_ID)
    if (!root) return []
    const out: StewardshipClaim[] = [root.claim]
    let firstFor: StewardshipClaim | null = null
    let firstAgainst: StewardshipClaim | null = null
    for (const id of root.childIds) {
      const node = index.byId.get(id)
      if (!node) continue
      if (!firstFor && node.claim.side === 'supports') firstFor = node.claim
      if (!firstAgainst && node.claim.side === 'opposes') firstAgainst = node.claim
    }
    if (firstFor) out.push(firstFor)
    if (firstAgainst) out.push(firstAgainst)
    return out
  })()

  const total = index.byId.size
  const deepest = index.maxDepth

  return (
    <>
      <Header />
      <main className="bg-surface-secondary pb-16">
        <div className="mx-auto max-w-5xl px-4 pt-8 md:px-8">
          <Link
            to="/communities"
            className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-body focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            <span aria-hidden="true">←</span> All communities
          </Link>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-text-body md:text-4xl">
            Pay for Power
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-text-secondary">
            Every civic platform has to answer how it pays for itself, and the answer
            shapes everything it does afterwards. This is that argument, in the open,
            about us.
          </p>

          <div className="mt-6 rounded-xl border-l-[3px] border-l-ev-teal bg-surface-card p-5 shadow-sm dark:border-l-ev-teal-light">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              The proposition
            </p>
            <p className="mt-2 text-lg leading-snug text-text-body">
              {index.byId.get(STEWARDSHIP_PROPOSITION_ID)?.claim.body}
            </p>
            <p className="mt-3 text-sm text-text-secondary">
              Written by Chris Andrews · {total} claims · {deepest} levels of reply
            </p>
          </div>
        </div>

        {/* What a map is worth before it is big. */}
        <section className="mx-auto mt-12 max-w-5xl px-4 md:px-8">
          <h2 className="text-xl font-bold text-text-body">A map earns its keep at three claims</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-text-secondary">
            You do not need a finished argument for this to be useful. On the first day a
            community has a question and two answers, and the map already does the one thing
            a comment thread never does: it says which side each answer is on, and keeps the
            answer attached to the thing it answers.
          </p>
          <div className="mt-5">
            <ArgumentIcicle
              claims={openingThree}
              height={150}
              label="The same argument on its first day: three claims"
            />
          </div>
        </section>

        {/* The whole thing. */}
        <section className="mx-auto mt-14 max-w-5xl px-4 md:px-8">
          <h2 className="text-xl font-bold text-text-body">
            And the same argument, {total} claims later
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-text-secondary">
            Nothing scrolls and nothing is on another page. Width is depth, height is how
            much of the argument hangs beneath a claim — so the branches that drew the real
            disagreement are the tall ones, and you can see that before you have read a word.
            Click any claim to open what answers it.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-secondary">
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-sm border-l-[3px] border-l-claim-supports bg-claim-supports/20 [border-left-style:solid]" aria-hidden="true" />
              Supports the claim to its left
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-sm border-l-[3px] border-l-claim-opposes bg-claim-opposes/20 [border-left-style:dashed]" aria-hidden="true" />
              Opposes it
            </span>
          </div>

          <div className="mt-4">
            <ArgumentIcicle
              claims={stewardshipClaims}
              height={540}
              onSelect={setSelected}
              label={`The full argument: ${total} claims`}
            />
          </div>

          {/* Under the map rather than beside it: a panel alongside costs the
              deepest column about 40% of its width, and that column is where
              the sentences are longest. */}
          <aside
            aria-live="polite"
            className="mt-4 min-h-[6.5rem] rounded-xl border border-border-light bg-surface-card p-5 shadow-sm"
          >
            {selected ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  {selected.side === 'supports'
                    ? 'Supporting argument'
                    : selected.side === 'opposes'
                      ? 'Opposing argument'
                      : 'The proposition'}
                </p>
                <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-text-body">
                  {selected.body}
                </p>
              </>
            ) : (
              <p className="text-sm leading-relaxed text-text-secondary">
                Pick a claim above and it will be written out here in full. The bands are cut
                to fit; this is not.
              </p>
            )}
          </aside>
        </section>

        <section className="mx-auto mt-14 max-w-3xl px-4 md:px-8">
          <h2 className="text-xl font-bold text-text-body">Why this one</h2>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary">
            We did not pick a safe example. If Empowered Vote sells user data, everything
            else on this site is worth less, and the argument for doing it anyway is not
            stupid — it is the ordinary pressure every organisation like this one is under.
            Mapping it is how we expect any community here to handle a question it has not
            settled, so it would be strange to ask that of anyone else and not do it
            ourselves.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary">
            Nothing here is decided. This is one person's argument, laid out so the weak
            parts are as easy to find as the strong ones.
          </p>
          <Link
            to="/communities"
            className="mt-6 inline-flex items-center gap-1.5 font-medium text-text-primary hover:underline focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            Find your issue
            <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>
    </>
  )
}
