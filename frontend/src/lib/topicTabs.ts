// The tabs under a topic's question, in order. Shared by a community's page
// and the site's own published argument (see components/TopicTabs.tsx).
export type TopicTabId = 'positions' | 'arguments' | 'discussion'

export const TOPIC_TABS: { id: TopicTabId; label: string }[] = [
  { id: 'arguments', label: 'Arguments' },
  { id: 'positions', label: 'Positions' },
  { id: 'discussion', label: 'Discussion' },
]
