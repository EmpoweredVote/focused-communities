import { describe, expect, it } from 'vitest'
import {
  STACK_MAX_INDENT_REM,
  stackIndent,
  stackIndentFlat,
  stackIndentRem,
} from './claimStack'

/**
 * The server allows 50 levels (`MAX_CLAIM_DEPTH` in ev-accounts, root = depth 0),
 * so every claim is read at some step from 0 to 50.
 */
const SERVER_MAX_DEPTH = 50
const steps = Array.from({ length: SERVER_MAX_DEPTH + 1 }, (_, i) => i)

describe('stackIndentRem', () => {
  it('never puts a step level with the one it answers, while it has room', () => {
    // The regression: a capped indent let a claim share its parent's left edge,
    // and the elbow joint between them then read as a sibling connector.
    for (const step of steps.filter((s) => !stackIndentFlat(s) && s > 0)) {
      expect(stackIndentRem(step)).toBeGreaterThan(stackIndentRem(step - 1))
    }
  })

  it('steps by a whole step while there is room, then by a visible fraction', () => {
    expect(stackIndentRem(0)).toBe(0)
    expect(stackIndentRem(5)).toBe(6.25)
    // Depth 6 is where the old cap collided with depth 5.
    expect(stackIndentRem(6)).toBeGreaterThan(stackIndentRem(5))
    expect(stackIndentRem(6) - stackIndentRem(5)).toBeGreaterThanOrEqual(0.25)
  })

  it('keeps the order readable well past any argument seen so far', () => {
    for (let step = 1; step <= 12; step++) {
      expect(stackIndentFlat(step)).toBe(false)
    }
  })

  it('never indents past the ceiling, so a deep trail cannot squeeze the card away', () => {
    for (const step of steps) {
      expect(stackIndentRem(step)).toBeLessThanOrEqual(STACK_MAX_INDENT_REM)
    }
    expect(stackIndentRem(SERVER_MAX_DEPTH)).toBe(STACK_MAX_INDENT_REM)
  })

  it('never goes backwards, at any depth the server allows', () => {
    for (const step of steps.slice(1)) {
      expect(stackIndentRem(step)).toBeGreaterThanOrEqual(stackIndentRem(step - 1))
    }
  })

  it('treats a negative step as the top of the stack rather than a negative margin', () => {
    expect(stackIndentRem(-3)).toBe(0)
  })
})

describe('stackIndentFlat', () => {
  it('is false at the top, which has nothing above it to collide with', () => {
    expect(stackIndentFlat(0)).toBe(false)
  })

  it('marks exactly the steps the indent can no longer separate', () => {
    for (const step of steps.slice(1)) {
      expect(stackIndentFlat(step)).toBe(stackIndentRem(step) === stackIndentRem(step - 1))
    }
  })

  it('turns on once the ceiling is reached and stays on', () => {
    const first = steps.slice(1).find((s) => stackIndentFlat(s))
    expect(first).toBeDefined()
    for (let step = first!; step <= SERVER_MAX_DEPTH; step++) {
      expect(stackIndentFlat(step)).toBe(true)
    }
  })
})

describe('stackIndent', () => {
  it('is a rem length', () => {
    expect(stackIndent(0)).toBe('0rem')
    expect(stackIndent(2)).toBe('2.5rem')
    expect(stackIndent(SERVER_MAX_DEPTH)).toBe(`${STACK_MAX_INDENT_REM}rem`)
  })
})
