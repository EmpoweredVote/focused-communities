// Security audit 2026-12, F6-03. The site's Content-Security-Policy will forbid inline
// scripts, so index.html must load every script from a file. These tests fail on the old
// index.html, which carried the theme resolver inline.
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import indexHtml from '../index.html?raw'
import themeInit from '../public/theme-init.js?raw'

const doc = () => new DOMParser().parseFromString(indexHtml, 'text/html')

describe('index.html has no inline script (CSP script-src without unsafe-inline)', () => {
  it('every <script> has a src and no body', () => {
    const scripts = [...doc().querySelectorAll('script')]
    expect(scripts.length).toBeGreaterThan(0)
    for (const s of scripts) {
      expect(s.getAttribute('src'), s.outerHTML.slice(0, 80)).toBeTruthy()
      expect(s.textContent?.trim()).toBe('')
    }
  })

  it('no inline event handler attributes (onload=, onclick=, ...)', () => {
    for (const el of doc().querySelectorAll('*')) {
      for (const a of el.getAttributeNames()) expect(a.startsWith('on'), `${el.tagName} ${a}`).toBe(false)
    }
  })

  it('no javascript: URLs', () => {
    expect(indexHtml).not.toMatch(/javascript:/i)
  })

  it('the theme resolver runs as a plain blocking script in <head>', () => {
    const head = [...doc().head.querySelectorAll('script')].map((s) => s.outerHTML)
    const theme = head.find((h) => h.includes('src="/theme-init.js"'))
    expect(theme).toBeTruthy()
    // No async/defer/module: it must run before first paint, or the visitor sees a theme flash.
    expect(theme).not.toMatch(/async|defer|type="module"/)
  })
})

describe('theme-init.js still resolves the theme before paint', () => {
  const run = () => new Function(themeInit)()
  const isDark = () => document.documentElement.classList.contains('dark')
  const realMatchMedia = window.matchMedia
  // jsdom has no matchMedia; stand in for the OS preference.
  const osPrefersLight = (light: boolean) => {
    window.matchMedia = ((q: string) => ({ matches: light && q === '(prefers-color-scheme: light)' })) as unknown as typeof window.matchMedia
  }

  beforeEach(() => {
    document.documentElement.className = ''
    localStorage.clear()
  })
  afterEach(() => {
    window.matchMedia = realMatchMedia
  })

  it('no stored choice and no light OS preference: dark', () => {
    osPrefersLight(false)
    run()
    expect(isDark()).toBe(true)
  })

  it('no stored choice and a light OS preference: light', () => {
    osPrefersLight(true)
    run()
    expect(isDark()).toBe(false)
  })

  it('a stored dark choice wins over a light OS preference', () => {
    osPrefersLight(true)
    localStorage.setItem('ev:color-scheme', 'dark')
    run()
    expect(isDark()).toBe(true)
  })

  it('a stored light choice wins over a dark OS preference', () => {
    osPrefersLight(false)
    localStorage.setItem('ev:color-scheme', 'light')
    run()
    expect(isDark()).toBe(false)
  })
})
