import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { StewardshipSection } from './StewardshipSection'

// jsdom has no matchMedia and useTheme calls it unguarded on mount, the same
// stand-in indexHtmlCsp.test.ts uses. Light, so the section renders the
// light mark; the dark one is the same artwork with the house colour swap.
beforeEach(() => {
  window.matchMedia = ((q: string) => ({
    matches: q === '(prefers-color-scheme: light)',
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
})

afterEach(cleanup)

function renderSection() {
  return render(
    <MemoryRouter>
      <StewardshipSection />
    </MemoryRouter>,
  )
}

describe('StewardshipSection', () => {
  it('is a category row called Empowered Stewardship, holding the Pay for Power card', () => {
    renderSection()
    expect(screen.getByRole('heading', { name: 'Empowered Stewardship' })).toBeInTheDocument()
    const card = screen.getByRole('link', { name: /Pay for Power/i })
    expect(card).toHaveAttribute('href', '/stewardship')
  })

  it('uses the wordless mark, and hides it from screen readers because the heading says the name', () => {
    const { container } = renderSection()
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toMatch(/ev-symbol(-dark)?\.svg$/)
    // The mark carries no words, so an alt text here would be read twice.
    expect(img.getAttribute('alt')).toBe('')
    expect(img.getAttribute('aria-hidden')).toBe('true')
  })

  it('is a labelled landmark, so it can be skipped', () => {
    renderSection()
    expect(screen.getByRole('region', { name: 'Empowered Stewardship' })).toBeInTheDocument()
  })

  it('wears the directory card, not a colour of its own', () => {
    // The whole point of the rewrite: this row is one of the directory's,
    // drawn with the directory's card. A coral fill here would make it an
    // advertisement again. Checked as classes because jsdom paints nothing.
    renderSection()
    const card = screen.getByRole('link', { name: /Pay for Power/i })
    expect(card.className).toContain('bg-surface-card')
    expect(card.className).toContain('hover:border-ev-teal')
    expect(card.className).not.toMatch(/bg-ev-coral/)
  })
})
