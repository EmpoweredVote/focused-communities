import type { ShapeNode } from '../types'

/**
 * Sunburst layout for the argument map. The main claim is the centre disc;
 * each ring outwards is one level deeper, and every argument's slice sits
 * directly outside the argument it answers, inside that argument's angle. A
 * slice's angle is its share of the leaves below it, so the children of an
 * argument fill exactly its span.
 *
 * Around the main claim, supporting arguments run anticlockwise from the top
 * (the left side) and opposing ones clockwise (the right side), matching the
 * columns. Deeper down, each parent's span holds its supporting answers first,
 * then its opposing ones, strongest first within each.
 *
 * Angles are radians in SVG space (y down): 0 is 3 o'clock, -π/2 is 12 o'clock,
 * and increasing angle runs clockwise. Pure and dependency-free.
 */

export interface SunburstArc {
  node: ShapeNode
  /** Ring index: 1 is the ring around the centre. */
  ring: number
  a0: number
  a1: number
}

export interface SunburstLayout {
  root: ShapeNode | null
  arcs: SunburstArc[]
  rings: number
  /** Arguments that cannot be placed: their parent is missing from the shape. */
  unplaced: number
}

const TOP = -Math.PI / 2

function sortSiblings(a: ShapeNode, b: ShapeNode): number {
  if (a.side !== b.side) return a.side === 'supports' ? -1 : 1
  return b.impact - a.impact
}

export function layoutSunburst(shape: ShapeNode[]): SunburstLayout {
  const ids = new Set(shape.map((n) => n.id))
  const children = new Map<string, ShapeNode[]>()
  const roots: ShapeNode[] = []
  let unplaced = 0
  for (const n of shape) {
    if (n.parentId === null) roots.push(n)
    else if (!ids.has(n.parentId)) unplaced += 1
    else children.set(n.parentId, [...(children.get(n.parentId) ?? []), n])
  }
  for (const list of children.values()) list.sort(sortSiblings)

  const root = roots[0] ?? null
  if (!root) return { root: null, arcs: [], rings: 0, unplaced: shape.length }

  // Leaves under each node (a leaf counts itself). The seen-set keeps a
  // malformed payload with a cycle from looping; whatever it skips is unplaced.
  const leaves = new Map<string, number>()
  const seen = new Set<string>()
  const count = (n: ShapeNode): number => {
    seen.add(n.id)
    const kids = (children.get(n.id) ?? []).filter((k) => !seen.has(k.id))
    children.set(n.id, kids)
    const v = kids.length === 0 ? 1 : kids.reduce((sum, k) => sum + count(k), 0)
    leaves.set(n.id, v)
    return v
  }
  const total = count(root)

  const arcs: SunburstArc[] = []
  let rings = 0
  const fill = (n: ShapeNode, ring: number, a0: number, a1: number) => {
    arcs.push({ node: n, ring, a0, a1 })
    rings = Math.max(rings, ring)
    let cur = a0
    for (const k of children.get(n.id) ?? []) {
      const span = ((a1 - a0) * leaves.get(k.id)!) / leaves.get(n.id)!
      fill(k, ring + 1, cur, cur + span)
      cur += span
    }
  }

  const full = 2 * Math.PI
  let left = TOP
  let right = TOP
  for (const k of children.get(root.id) ?? []) {
    const span = (full * leaves.get(k.id)!) / total
    if (k.side === 'opposes') {
      fill(k, 1, right, right + span)
      right += span
    } else {
      fill(k, 1, left - span, left)
      left -= span
    }
  }

  // Every node not reached from the root (other roots, cycles) is unplaced.
  unplaced += shape.filter((n) => n.parentId === null || ids.has(n.parentId)).length - seen.size
  return { root, arcs, rings, unplaced }
}
