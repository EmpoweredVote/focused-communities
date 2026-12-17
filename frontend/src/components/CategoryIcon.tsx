import type { ReactNode } from 'react'
import { categoryIconKey, categoryTone, type IconKey } from '../lib/category'

/**
 * An icon for a Compass category. Category titles come from the API
 * (/api/compass/categories), so they are matched by keyword rather than by
 * exact string: a renamed category keeps its icon as long as its subject
 * word survives, and one this file does not know gets the generic list.
 *
 * Icons and colours match Empowered Essentials (essentials.empowered.vote,
 * its topic headings on a politician's page), so a category looks the same
 * across the two apps: Lucide 24×24 stroke icons, one colour per category
 * with a lighter shade for dark mode, on a tinted circle (the colour at about
 * 12% in light mode and 18% in dark, as Essentials draws it).
 */

const PATHS: Record<IconKey, ReactNode> = {
  // Banknote
  economy: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  // Graduation cap
  education: (
    <>
      <path d="M22 10 12 5 2 10l10 5 10-5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
      <path d="M22 10v6" />
    </>
  ),
  // Two people
  rights: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  // Ballot box with a tick
  governance: (
    <>
      <path d="m9 12 2 2 4-4" />
      <path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z" />
      <path d="M22 19H2" />
    </>
  ),
  // Gavel
  judicial: (
    <>
      <path d="m14.5 12.5-8 8a2.12 2.12 0 1 1-3-3l8-8" />
      <path d="m16 16 6-6" />
      <path d="m8 8 6-6" />
      <path d="m9 7 8 8" />
      <path d="m21 11-8-8" />
    </>
  ),
  // Siren
  safety: (
    <>
      <path d="M7 18v-6a5 5 0 1 1 10 0v6" />
      <path d="M5 21a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1z" />
      <path d="M21 12h1M2 12h1M12 2v1M18.5 4.5 18 5M4.93 4.93l.71.71" />
      <path d="M12 12v6" />
    </>
  ),
  // Stethoscope
  health: (
    <>
      <path d="M11 2v2M5 2v2" />
      <path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1" />
      <path d="M8 15a6 6 0 0 0 12 0v-3" />
      <circle cx="20" cy="10" r="2" />
    </>
  ),
  // Globe
  foreign: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </>
  ),
  // Leaf
  environment: (
    <>
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </>
  ),
  // Chip
  technology: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
    </>
  ),
  // List
  other: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3 6h.01M3 12h.01M3 18h.01" />
    </>
  ),
}

export function CategoryIcon({ title, className = 'h-5 w-5' }: { title: string | null | undefined; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[categoryIconKey(title)]}
    </svg>
  )
}

/**
 * The icon on its tinted circle, in the category's colour, as Essentials
 * shows a topic heading. `size` sets the circle; the icon is about half of it.
 */
export function CategoryBadge({
  title,
  className = 'h-9 w-9',
  iconClassName = 'h-[19px] w-[19px]',
}: {
  title: string | null | undefined
  className?: string
  iconClassName?: string
}) {
  const tone = categoryTone(title)
  return (
    <span className={`flex flex-shrink-0 items-center justify-center rounded-full ${tone.badge} ${tone.text} ${className}`}>
      <CategoryIcon title={title} className={iconClassName} />
    </span>
  )
}
