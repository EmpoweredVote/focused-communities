import { Link } from 'react-router'

interface TopicCardProps {
  to: string
  name: string
  /** The topic's question. Without one, the description stands in. */
  question?: string | null
  description?: string
}

/**
 * One topic in the directory: its name, its question (or description), and
 * the arrow. The whole card is the link, so the arrow is decoration: a teal
 * circle that nudges right on hover.
 *
 * Shared by every Compass topic and the site's own Pay for Power card, so
 * every card in the directory reads the same.
 */
export function TopicCard({ to, name, question, description }: TopicCardProps) {
  return (
    <Link
      to={to}
      className="group flex h-full flex-col rounded-xl border border-border-light bg-surface-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-ev-teal hover:shadow-md focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring dark:hover:border-ev-teal-light"
    >
      <span className="font-semibold leading-snug text-text-body">{name}</span>
      <span className="mt-3 flex flex-1 items-end gap-3">
        {question ? (
          <span className="flex-1 self-start text-[15px] leading-snug text-text-body">{question}</span>
        ) : (
          <span className="flex-1 self-start text-sm leading-relaxed text-text-secondary line-clamp-3">{description}</span>
        )}
        <span
          aria-hidden="true"
          className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-ev-teal text-white transition-transform group-hover:translate-x-0.5 dark:bg-ev-teal-light dark:text-ev-black"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
            <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.64l-3.97-3.97a.75.75 0 1 1 1.06-1.06l5.25 5.25a.75.75 0 0 1 0 1.06l-5.25 5.25a.75.75 0 1 1-1.06-1.06l3.97-3.97H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
          </svg>
        </span>
      </span>
    </Link>
  )
}
