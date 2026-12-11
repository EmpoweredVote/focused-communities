import { describe, expect, it } from 'vitest'
import { layoutSunburst } from './sunburst'
import type { ShapeNode } from '../types'

const n = (id: string, parentId: string | null, side: ShapeNode['side'], depth: number): ShapeNode => ({
  id, parentId, side, depth, impact: 5, isHidden: false, mergedInto: null,
})
const SHAPE = [
  n('root', null, null, 0),
  n('s1', 'root', 'supports', 1),
  n('s2', 'root', 'supports', 1),
  n('o1', 'root', 'opposes', 1),
  n('s1a', 's1', 'supports', 2),
  n('s1b', 's1', 'opposes', 2),
]
const arc = (l: ReturnType<typeof layoutSunburst>, id: string) => l.arcs.find((a) => a.node.id === id)!
const TOP = -Math.PI / 2

describe('layoutSunburst', () => {
  it('puts each argument one ring out from the one it answers, inside its angle', () => {
    const l = layoutSunburst(SHAPE)
    expect(l.rings).toBe(2)
    for (const node of SHAPE.filter((x) => x.parentId && x.parentId !== 'root')) {
      const child = arc(l, node.id), parent = arc(l, node.parentId!)
      expect(child.ring).toBe(parent.ring + 1)
      expect(child.a0).toBeGreaterThanOrEqual(parent.a0 - 1e-9)
      expect(child.a1).toBeLessThanOrEqual(parent.a1 + 1e-9)
    }
  })

  it('fills the whole first ring, sized by the arguments under each slice', () => {
    const l = layoutSunburst(SHAPE)
    const first = l.arcs.filter((a) => a.ring === 1)
    const total = first.reduce((sum, a) => sum + (a.a1 - a.a0), 0)
    expect(total).toBeCloseTo(2 * Math.PI)
    // s1 has two leaves under it, s2 and o1 one each.
    const s1 = arc(l, 's1'), s2 = arc(l, 's2')
    expect(s1.a1 - s1.a0).toBeCloseTo(2 * (s2.a1 - s2.a0))
  })

  it('runs supporting arguments left from the top and opposing ones right', () => {
    const l = layoutSunburst(SHAPE)
    for (const id of ['s1', 's2']) expect(arc(l, id).a1).toBeLessThanOrEqual(TOP + 1e-9)
    expect(arc(l, 'o1').a0).toBeCloseTo(TOP)
  })

  it('counts arguments it cannot place instead of dropping them silently', () => {
    const l = layoutSunburst([...SHAPE, n('lost', 'gone', 'supports', 3)])
    expect(l.unplaced).toBe(1)
    expect(l.arcs).toHaveLength(SHAPE.length - 1)
  })

  it('survives a cycle in a malformed payload', () => {
    const l = layoutSunburst([n('a', null, null, 0), n('b', 'c', 'supports', 1), n('c', 'b', 'supports', 1)])
    expect(l.arcs).toHaveLength(0)
    expect(l.unplaced).toBe(2)
  })
})
