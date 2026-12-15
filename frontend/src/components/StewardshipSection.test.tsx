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
  it('names itself and sends the reader to the argument', () => {
    renderSection()
    expect(screen.getByRole('heading', { name: 'EmpoweredStewardship' })).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /Pay for Power/i })
    expect(link).toHaveAttribute('href', '/stewardship')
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
    const section = screen.getByRole('region', { name: 'EmpoweredStewardship' })
    expect(section).toBeInTheDocument()
  })
})
