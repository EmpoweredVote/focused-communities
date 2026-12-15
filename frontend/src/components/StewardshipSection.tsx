import { Link } from 'react-router'
import { useTheme } from '../hooks/useTheme'
import { STEWARDSHIP_QUESTION } from '../content/stewardshipArgument'

/**
 * Empowered Stewardship in the directory: a category row like every other,
 * holding one card.
 *
 * It is deliberately not a banner. The directory's whole structure is
 * "category heading, then the cards in it", and this is one more of those —
 * the heading's icon slot carries the wordless EV mark where a category
 * carries its Compass icon, and the card is the same card, so the row reads
 * as part of the page rather than as an advertisement stuck on top of it.
 *
 * It takes no colour of its own for the same reason. The card's hover edge,
 * the yellow question rule and the "Open community" line are the directory's,
 * not this section's.
 */
export function StewardshipSection() {
  const { isDark } = useTheme()

  return (
    <section aria-label="Empowered Stewardship">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2.5 text-lg font-bold text-text-body">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-hover text-text-primary">
            {/* The mark sits where a category's icon sits, at the icon's size. */}
            <img
              src={isDark ? '/images/ev-symbol-dark.svg' : '/images/ev-symbol.svg'}
              alt=""
              aria-hidden="true"
              className="h-[18px] w-[18px] object-contain"
            />
          </span>
          Empowered Stewardship
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/stewardship"
          className="group flex h-full flex-col rounded-xl border border-border-light bg-surface-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-ev-teal hover:shadow-md focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring dark:hover:border-ev-teal-light"
        >
          <span className="font-semibold leading-snug text-text-body">Pay for Power</span>
          <span className="mt-2 flex gap-2.5">
            <span className="mt-0.5 w-1 flex-shrink-0 self-stretch rounded-full bg-ev-yellow" aria-hidden="true" />
            <span className="text-[15px] leading-snug text-text-body">{STEWARDSHIP_QUESTION}</span>
          </span>
          <span className="mt-auto pt-4 inline-flex items-center gap-1 text-sm font-medium text-text-primary">
            Open community
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.64l-3.97-3.97a.75.75 0 1 1 1.06-1.06l5.25 5.25a.75.75 0 0 1 0 1.06l-5.25 5.25a.75.75 0 1 1-1.06-1.06l3.97-3.97H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
            </svg>
          </span>
        </Link>
      </div>
    </section>
  )
}
