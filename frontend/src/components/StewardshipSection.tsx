import { Link } from 'react-router'
import { useTheme } from '../hooks/useTheme'

/**
 * The Empowered Stewardship band, above the directory.
 *
 * It is here because the directory is where someone arrives with no community
 * of their own and nothing yet to read. Every community below holds a question
 * and, today, no argument — so the first thing the page can actually show is
 * an argument Empowered Vote has with itself, about how it pays for any of
 * this.
 *
 * The mark carries the name, the way the header's does, so the band does not
 * repeat "Empowered Vote" twice in two typefaces.
 */
export function StewardshipSection() {
  const { isDark } = useTheme()

  return (
    <section
      aria-labelledby="stewardship-heading"
      className="border-b border-border-light bg-surface-primary"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-4 py-10 text-center md:px-8">
        <img
          src={isDark ? '/images/ev-symbol-dark.svg' : '/images/ev-symbol.svg'}
          alt=""
          aria-hidden="true"
          className="h-12 w-auto md:h-14"
        />

        <h2 id="stewardship-heading" className="text-2xl font-extrabold tracking-tight md:text-3xl">
          <span className="text-ev-teal dark:text-ev-teal-light">Empowered</span>
          <span className="text-ev-coral-text dark:text-ev-coral">Stewardship</span>
        </h2>

        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          Every community here will one day hold an argument map. Here is ours, about a
          question we have not settled: whether Empowered Vote should be allowed to sell
          anything at all. Read it to see what a map does to a disagreement — the case for,
          the case against, and every objection someone has already answered.
        </p>

        {/* R79's escape hatch, spent here. The house button is bg-ev-coral with
            white on it, which index.contrast.test.ts records at 3.14:1 across
            its ten other call sites; this one is the most prominent call to
            action on the directory, so it takes --color-ev-coral-hover instead
            — 4.64:1 with white, in both themes, since the token has no dark
            override. That leaves no darker coral for a hover fill, and the only
            lighter one is the 3.14:1 it just left, so hover is told by the
            shadow and by the arrow moving rather than by the colour. The arrow
            is motion-safe; the shadow is not, so the hover still reads when
            motion is turned off. */}
        <Link
          to="/stewardship"
          className="group inline-flex items-center gap-2 rounded-lg bg-ev-coral-hover px-5 py-2.5 font-semibold text-white shadow-sm transition-shadow hover:shadow-md focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          Pay for Power
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M3 10a.75.75 0 0 1 .75-.75h10.64l-3.97-3.97a.75.75 0 1 1 1.06-1.06l5.25 5.25a.75.75 0 0 1 0 1.06l-5.25 5.25a.75.75 0 1 1-1.06-1.06l3.97-3.97H3.75A.75.75 0 0 1 3 10Z"
              clipRule="evenodd"
            />
          </svg>
        </Link>
      </div>
    </section>
  )
}
