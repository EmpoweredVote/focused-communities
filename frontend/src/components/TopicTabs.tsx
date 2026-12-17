import { TOPIC_TABS, type TopicTabId } from '../lib/topicTabs'

interface TopicTabsProps {
  tab: TopicTabId
  onChange: (next: TopicTabId) => void
}

/**
 * The tabs under a topic's question: the argument (with its map), positions
 * and the discussion. Stacked they made the page very long. The panels they
 * control are `panel-<id>`, labelled by `tab-<id>`.
 *
 * Shared by a community's page and the site's own published argument, so
 * every topic on the site is read through the same three tabs.
 */
export function TopicTabs({ tab, onChange }: TopicTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Explore this topic"
      className="mb-6 flex gap-4 overflow-x-auto border-b border-border-light sm:gap-6"
    >
      {TOPIC_TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`tab-${t.id}`}
          aria-selected={tab === t.id}
          aria-controls={`panel-${t.id}`}
          tabIndex={tab === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
            e.preventDefault()
            const i = TOPIC_TABS.findIndex((x) => x.id === tab)
            const next = TOPIC_TABS[(i + (e.key === 'ArrowRight' ? 1 : TOPIC_TABS.length - 1)) % TOPIC_TABS.length]
            onChange(next.id)
            document.getElementById(`tab-${next.id}`)?.focus()
          }}
          className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-1 pb-3 text-base font-semibold transition-colors sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
            tab === t.id
              ? 'border-text-primary text-text-primary'
              : 'border-transparent text-text-secondary hover:text-text-body'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
