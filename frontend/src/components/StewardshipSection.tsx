import { TopicCard } from './TopicCard'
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
 * It takes no colour of its own for the same reason: the card is the
 * directory's TopicCard, the one every Compass topic uses.
 */
export function StewardshipSection() {
  const { isDark } = useTheme()

  return (
    <section aria-label="Empowered Stewardship">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2.5 text-lg font-bold text-text-body">
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-surface-hover text-text-primary">
            {/* The mark sits where a category's icon sits, at the icon's size. */}
            <img
              src={isDark ? '/images/ev-symbol-dark.svg' : '/images/ev-symbol.svg'}
              alt=""
              aria-hidden="true"
              className="h-[19px] w-[19px] object-contain"
            />
          </span>
          Empowered Stewardship
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <TopicCard to="/stewardship" name="Pay for Power" question={STEWARDSHIP_QUESTION} />
      </div>
    </section>
  )
}
