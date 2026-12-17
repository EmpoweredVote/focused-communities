/**
 * Which Compass category a title belongs to, and its colours (matched to
 * Empowered Essentials). Kept apart from CategoryIcon.tsx so that file exports
 * components only.
 */

export type IconKey =
  | 'rights'
  | 'economy'
  | 'education'
  | 'environment'
  | 'foreign'
  | 'governance'
  | 'health'
  | 'judicial'
  | 'safety'
  | 'technology'
  | 'other'

const MATCHERS: [IconKey, RegExp][] = [
  ['rights', /civil rights|social policy/i],
  ['economy', /econom|labor|labour/i],
  ['education', /educat|school/i],
  ['environment', /environment|climate/i],
  ['foreign', /foreign|national security/i],
  ['governance', /governance|democracy|institution/i],
  ['health', /health|safety net/i],
  ['judicial', /judicial|legal|court/i],
  ['safety', /public safety|law enforcement|police/i],
  ['technology', /technolog|data|innovation/i],
]

export function categoryIconKey(title: string | null | undefined): IconKey {
  if (!title) return 'other'
  return MATCHERS.find(([, re]) => re.test(title))?.[0] ?? 'other'
}

/**
 * Essentials' colours, written out as whole class names so Tailwind finds
 * them. `text` colours the icon; `badge` is the tinted circle behind it.
 */
// Essentials' colours, in both modes (technology aside, see there), so they stay bright in light
// mode. The icon always sits beside its category's name, so it is decorative
// and the name carries the meaning; four of them sit under 3:1 on their tint
// in light mode (economy 2.44, education 2.31, health 2.97, environment 2.70)
// and must never stand alone as the only label for a category.
const TONE: Record<IconKey, { text: string; badge: string }> = {
  economy: { text: 'text-[#ca8a04] dark:text-[#facc15]', badge: 'bg-[#ca8a041f] dark:bg-[#facc152e]' },
  education: { text: 'text-[#f97316] dark:text-[#fb923c]', badge: 'bg-[#f973161f] dark:bg-[#fb923c2e]' },
  rights: { text: 'text-[#0F766E] dark:text-[#2DD4BF]', badge: 'bg-[#0F766E1f] dark:bg-[#2DD4BF2e]' },
  governance: { text: 'text-[#18181b] dark:text-[#f5f5f4]', badge: 'bg-[#18181b1f] dark:bg-[#f5f5f42e]' },
  judicial: { text: 'text-[#78350f] dark:text-[#a47148]', badge: 'bg-[#78350f1f] dark:bg-[#a471482e]' },
  safety: { text: 'text-[#dc2626] dark:text-[#f87171]', badge: 'bg-[#dc26261f] dark:bg-[#f871712e]' },
  health: { text: 'text-[#0891b2] dark:text-[#22d3ee]', badge: 'bg-[#0891b21f] dark:bg-[#22d3ee2e]' },
  foreign: { text: 'text-[#2563eb] dark:text-[#60a5fa]', badge: 'bg-[#2563eb1f] dark:bg-[#60a5fa2e]' },
  environment: { text: 'text-[#16a34a] dark:text-[#4ade80]', badge: 'bg-[#16a34a1f] dark:bg-[#4ade802e]' },
  // Violet rather than Essentials' zinc grey, which sat beside "other"'s grey
  // and read as the same colour. 4.44:1 on its tint light, 4.86:1 dark.
  technology: { text: 'text-[#7c3aed] dark:text-[#a78bfa]', badge: 'bg-[#7c3aed1f] dark:bg-[#a78bfa2e]' },
  other: { text: 'text-[#6b7280] dark:text-[#a1a1aa]', badge: 'bg-[#6b72801f] dark:bg-[#a1a1aa2e]' },
}

/** The category's colour classes: `text` for the icon, `badge` for its circle. */
export function categoryTone(title: string | null | undefined) {
  return TONE[categoryIconKey(title)]
}
