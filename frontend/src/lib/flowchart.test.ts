import { describe, expect, it } from 'vitest'
import { BOX_H, BOX_W, layoutFlowchart } from './flowchart'
import type { ShapeNode } from '../types'

const n = (id: string, parentId: string | null, side: ShapeNode['side'], depth: number): ShapeNode => ({
  id, parentId, side, depth, impact: 5, isHidden: false, mergedInto: null,
})
const SHAPE = [
  n('root', null, null, 0),
  n('o1', 'root', 'opposes', 1),
  n('s1', 'root', 'supports', 1),
  n('s1a', 's1', 'supports', 2),
  n('s1b', 's1', 'opposes', 2),
]
const box = (l: ReturnType<typeof layoutFlowchart>, id: string) => l.boxes.find((b) => b.node.id === id)!

describe('layoutFlowchart', () => {
  it('puts each argument one row below the one it answers, joined by a line', () => {
    const l = layoutFlowchart(SHAPE)
    for (const node of SHAPE.filter((x) => x.parentId)) {
      expect(box(l, node.id).level).toBe(box(l, node.parentId!).level + 1)
      expect(box(l, node.id).y).toBeGreaterThan(box(l, node.parentId!).y)
      expect(l.edges.some((e) => e.from === node.parentId && e.to === node.id)).toBe(true)
    }
  })

  it('centres a parent above its children and never overlaps boxes', () => {
    const l = layoutFlowchart(SHAPE)
    const s1 = box(l, 's1'), a = box(l, 's1a'), b = box(l, 's1b')
    expect(s1.x).toBeCloseTo((a.x + b.x) / 2)
    for (const p of l.boxes)
      for (const q of l.boxes)
        if (p !== q && p.level === q.level) expect(Math.abs(p.x - q.x)).toBeGreaterThanOrEqual(BOX_W)
    // One row per level, so a deep argument stays short.
    expect(l.height).toBeLessThanOrEqual(3 * BOX_H + 2 * 40)
  })

  it('lists supporting answers before opposing ones', () => {
    const l = layoutFlowchart(SHAPE)
    expect(box(l, 's1').x).toBeLessThan(box(l, 'o1').x)
  })

  it('lays the same argument out left to right when asked for horizontal', () => {
    const l = layoutFlowchart(SHAPE, 'horizontal')
    for (const node of SHAPE.filter((x) => x.parentId)) {
      expect(box(l, node.id).level).toBe(box(l, node.parentId!).level + 1)
      expect(box(l, node.id).x).toBeGreaterThan(box(l, node.parentId!).x)
      expect(l.edges.some((e) => e.from === node.parentId && e.to === node.id)).toBe(true)
    }
    const s1 = box(l, 's1'), a = box(l, 's1a'), b = box(l, 's1b')
    expect(s1.y).toBeCloseTo((a.y + b.y) / 2)
    for (const p of l.boxes)
      for (const q of l.boxes)
        if (p !== q && p.level === q.level) expect(Math.abs(p.y - q.y)).toBeGreaterThanOrEqual(BOX_H)
    expect(box(l, 's1').y).toBeLessThan(box(l, 'o1').y)
    // One column per level, so a deep argument stays narrow.
    expect(l.width).toBeLessThanOrEqual(3 * BOX_W + 2 * 40)
  })

  it('counts arguments it cannot place, and survives a cycle', () => {
    expect(layoutFlowchart([...SHAPE, n('lost', 'gone', 'supports', 3)]).unplaced).toBe(1)
    const cyc = layoutFlowchart([n('a', null, null, 0), n('b', 'c', 'supports', 1), n('c', 'b', 'supports', 1)])
    expect(cyc.boxes.map((b) => b.node.id)).toEqual(['a'])
    expect(cyc.unplaced).toBe(2)
  })
})
