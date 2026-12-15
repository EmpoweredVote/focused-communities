import { describe, it, expect } from 'vitest'
import { indexClaims, layoutIcicle, ancestry, subtree, weightOf } from './icicle'
import type { StewardshipClaim } from '../types'
import { stewardshipClaims } from '../content/stewardshipArgument'

function claim(
  id: string,
  parentId: string | null,
  side: StewardshipClaim['side'],
  body = `claim ${id}`,
): StewardshipClaim {
  return { id, parentId, side, body }
}

// root
//  ├ a (supports) ─ a1, a2
//  └ b (opposes)  ─ b1
const SMALL: StewardshipClaim[] = [
  claim('root', null, null),
  claim('a', 'root', 'supports'),
  claim('b', 'root', 'opposes'),
  claim('a1', 'a', 'supports'),
  claim('a2', 'a', 'opposes'),
  claim('b1', 'b', 'supports'),
]

describe('indexClaims', () => {
  it('finds the proposition and gives it depth 0', () => {
    const index = indexClaims(SMALL)
    expect(index.rootId).toBe('root')
    expect(index.byId.get('root')!.depth).toBe(0)
    expect(index.byId.get('a1')!.depth).toBe(2)
    expect(index.maxDepth).toBe(2)
  })

  it('counts a leaf as one row and a parent as the sum of its children', () => {
    const index = indexClaims(SMALL)
    const span = (id: string) => {
      const n = index.byId.get(id)!
      return n.b - n.a
    }
    expect(span('a1')).toBe(1)
    expect(span('a2')).toBe(1)
    expect(span('a')).toBe(2)
    expect(span('b')).toBe(1)
    expect(span('root')).toBe(3)
  })

  it('puts supporting answers before opposing ones, keeping written order within each', () => {
    const index = indexClaims([
      claim('root', null, null),
      claim('x1', 'root', 'opposes'),
      claim('x2', 'root', 'supports'),
      claim('x3', 'root', 'opposes'),
      claim('x4', 'root', 'supports'),
    ])
    expect(index.byId.get('root')!.childIds).toEqual(['x2', 'x4', 'x1', 'x3'])
  })

  it('drops a claim whose parent is missing rather than re-parenting it, and says how many', () => {
    const index = indexClaims([
      claim('root', null, null),
      claim('a', 'root', 'supports'),
      claim('orphan', 'gone', 'opposes'),
    ])
    expect(index.byId.has('orphan')).toBe(false)
    expect(index.unplaced).toBe(1)
    // The survivors are untouched.
    expect(index.byId.get('a')!.parentId).toBe('root')
  })

  it('returns an empty index when there is no proposition', () => {
    const index = indexClaims([claim('a', 'missing', 'supports')])
    expect(index.rootId).toBeNull()
    expect(index.byId.size).toBe(0)
    expect(index.unplaced).toBe(1)
  })

  it('handles a chain far deeper than the call stack would allow', () => {
    const deep: StewardshipClaim[] = [claim('n0', null, null)]
    for (let i = 1; i < 5000; i++) deep.push(claim(`n${i}`, `n${i - 1}`, 'supports'))
    const index = indexClaims(deep)
    expect(index.byId.size).toBe(5000)
    expect(index.maxDepth).toBe(4999)
    expect(index.byId.get('n4999')!.b - index.byId.get('n4999')!.a).toBe(1)
  })
})

describe('layoutIcicle', () => {
  it('fills the viewport: the focused claim spans the full height', () => {
    const index = indexClaims(SMALL)
    const layout = layoutIcicle(index, 'root')
    const rootBand = layout.bands.find((b) => b.node.claim.id === 'root')!
    expect(rootBand.top).toBe(0)
    expect(rootBand.height).toBe(1)
    expect(rootBand.left).toBe(0)
  })

  it('gives a parent exactly the span of its children, with no gap and no overlap', () => {
    const index = indexClaims(SMALL)
    const layout = layoutIcicle(index, 'root')
    const by = new Map(layout.bands.map((b) => [b.node.claim.id, b]))

    for (const band of layout.bands) {
      const kids = band.node.childIds.map((id) => by.get(id)!).filter(Boolean)
      if (kids.length === 0) continue
      const top = Math.min(...kids.map((k) => k.top))
      const bottom = Math.max(...kids.map((k) => k.top + k.height))
      expect(top).toBeCloseTo(band.top, 10)
      expect(bottom).toBeCloseTo(band.top + band.height, 10)

      // Siblings tile their parent: each starts where the last one ended.
      const sorted = [...kids].sort((x, y) => x.top - y.top)
      for (let i = 1; i < sorted.length; i++) {
        expect(sorted[i].top).toBeCloseTo(sorted[i - 1].top + sorted[i - 1].height, 10)
      }
    }
  })

  it('puts every band inside the viewport', () => {
    const index = indexClaims(SMALL)
    for (const focus of ['root', 'a', 'b']) {
      for (const band of layoutIcicle(index, focus).bands) {
        expect(band.top).toBeGreaterThanOrEqual(0)
        expect(band.left).toBeGreaterThanOrEqual(0)
        expect(band.top + band.height).toBeLessThanOrEqual(1 + 1e-9)
        expect(band.left + band.width).toBeLessThanOrEqual(1 + 1e-9)
      }
    }
  })

  it('zooming rescales and never reorders: a band above another stays above it', () => {
    const index = indexClaims(SMALL)
    const outer = layoutIcicle(index, 'root')
    const inner = layoutIcicle(index, 'a')

    const outerOrder = outer.bands
      .filter((b) => ['a1', 'a2'].includes(b.node.claim.id))
      .sort((x, y) => x.top - y.top)
      .map((b) => b.node.claim.id)
    const innerOrder = inner.bands
      .filter((b) => ['a1', 'a2'].includes(b.node.claim.id))
      .sort((x, y) => x.top - y.top)
      .map((b) => b.node.claim.id)
    expect(innerOrder).toEqual(outerOrder)

    // a1 had a third of the height under the proposition; under `a` it has half.
    const outerA1 = outer.bands.find((b) => b.node.claim.id === 'a1')!
    const innerA1 = inner.bands.find((b) => b.node.claim.id === 'a1')!
    expect(outerA1.height).toBeCloseTo(1 / 3, 10)
    expect(innerA1.height).toBeCloseTo(1 / 2, 10)
  })

  it('draws only the focused claim and what hangs beneath it', () => {
    const index = indexClaims(SMALL)
    const ids = layoutIcicle(index, 'a').bands.map((b) => b.node.claim.id)
    expect(ids.sort()).toEqual(['a', 'a1', 'a2'])
  })

  it('answers empty for a claim that is not there', () => {
    const layout = layoutIcicle(indexClaims(SMALL), 'nope')
    expect(layout.bands).toEqual([])
    expect(layout.leaves).toBe(0)
  })

  it('gives a leaf-only focus one full band rather than dividing by zero', () => {
    const layout = layoutIcicle(indexClaims(SMALL), 'b1')
    expect(layout.bands).toHaveLength(1)
    expect(layout.bands[0].height).toBe(1)
    expect(layout.bands[0].width).toBe(1)
    expect(layout.columns).toBe(1)
  })
})

describe('ancestry and subtree', () => {
  it('walks from the proposition down to the claim', () => {
    const index = indexClaims(SMALL)
    expect(ancestry(index, 'a1').map((n) => n.claim.id)).toEqual(['root', 'a', 'a1'])
    expect(ancestry(index, 'root').map((n) => n.claim.id)).toEqual(['root'])
  })

  it('counts what hangs beneath a claim, not counting the claim', () => {
    const index = indexClaims(SMALL)
    expect(weightOf(index, 'root')).toBe(5)
    expect(weightOf(index, 'a')).toBe(2)
    expect(weightOf(index, 'a1')).toBe(0)
  })

  it('returns the subtree in drawing order', () => {
    const index = indexClaims(SMALL)
    expect(subtree(index, 'root').map((n) => n.claim.id)).toEqual([
      'root', 'a', 'a1', 'a2', 'b', 'b1',
    ])
  })
})

describe('the published argument', () => {
  it('is one whole tree with nothing dropped', () => {
    const index = indexClaims(stewardshipClaims)
    expect(index.unplaced).toBe(0)
    expect(index.byId.size).toBe(stewardshipClaims.length)
    expect(stewardshipClaims.filter((c) => c.parentId === null)).toHaveLength(1)
  })

  it('has no duplicate ids and no empty bodies', () => {
    const ids = new Set(stewardshipClaims.map((c) => c.id))
    expect(ids.size).toBe(stewardshipClaims.length)
    for (const c of stewardshipClaims) expect(c.body.trim().length).toBeGreaterThan(0)
  })

  it('gives every claim but the proposition a side', () => {
    for (const c of stewardshipClaims) {
      if (c.parentId === null) expect(c.side).toBeNull()
      else expect(['supports', 'opposes']).toContain(c.side)
    }
  })

  it('tiles the viewport exactly at every level of zoom', () => {
    const index = indexClaims(stewardshipClaims)
    for (const [id] of index.byId) {
      const layout = layoutIcicle(index, id)
      const by = new Map(layout.bands.map((b) => [b.node.claim.id, b]))
      for (const band of layout.bands) {
        const kids = band.node.childIds.map((k) => by.get(k)!).filter(Boolean)
        if (kids.length === 0) continue
        const bottom = Math.max(...kids.map((k) => k.top + k.height))
        expect(bottom).toBeCloseTo(band.top + band.height, 9)
      }
    }
  })
})
