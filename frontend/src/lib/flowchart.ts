import type { ShapeNode } from '../types'

/**
 * Left-to-right flowchart layout for the argument map: the main claim on the
 * left, each argument's answers in the column to its right, joined by lines.
 * Depth runs across, so a deep argument needs one column per level rather
 * than one per leaf and the whole chart fits the page without scrolling.
 * Leaves take one row each, top to bottom; a parent sits centred beside its
 * children. Within a parent, supporting answers come first, then opposing
 * ones, strongest first in each. Pure and dependency-free.
 */

export const BOX_W = 40
export const BOX_H = 18
export const GAP_X = 22
export const GAP_Y = 5

export interface FlowBox {
  node: ShapeNode
  /** Top-left corner. */
  x: number
  y: number
  level: number
}

export interface FlowEdge {
  from: string
  to: string
  /** SVG path from the parent's right middle to the child's left middle. */
  d: string
}

export interface FlowLayout {
  boxes: FlowBox[]
  edges: FlowEdge[]
  width: number
  height: number
  /** Arguments whose parent is missing from the shape, so they are not drawn. */
  unplaced: number
}

function sortSiblings(a: ShapeNode, b: ShapeNode): number {
  if (a.side !== b.side) return a.side === 'supports' ? -1 : 1
  return b.impact - a.impact
}

export function layoutFlowchart(shape: ShapeNode[]): FlowLayout {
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

  const boxes: FlowBox[] = []
  const edges: FlowEdge[] = []
  const seen = new Set<string>()
  let row = 0
  let deepest = 0

  // Returns the box's centre y. The seen-set stops a cycle from looping.
  const place = (n: ShapeNode, level: number): number => {
    seen.add(n.id)
    deepest = Math.max(deepest, level)
    const kids = (children.get(n.id) ?? []).filter((k) => !seen.has(k.id))
    let cy: number
    if (kids.length === 0) {
      cy = row * (BOX_H + GAP_Y) + BOX_H / 2
      row += 1
    } else {
      const centres = kids.map((k) => place(k, level + 1))
      cy = (centres[0] + centres[centres.length - 1]) / 2
      const x0 = level * (BOX_W + GAP_X) + BOX_W
      const x1 = (level + 1) * (BOX_W + GAP_X)
      const xm = (x0 + x1) / 2
      kids.forEach((k, i) => {
        edges.push({ from: n.id, to: k.id, d: `M ${x0} ${cy} H ${xm} V ${centres[i]} H ${x1}` })
      })
    }
    boxes.push({ node: n, x: level * (BOX_W + GAP_X), y: cy - BOX_H / 2, level })
    return cy
  }
  for (const r of roots) place(r, 0)

  unplaced += shape.filter((n) => n.parentId === null || ids.has(n.parentId)).length - seen.size
  return {
    boxes,
    edges,
    width: boxes.length ? (deepest + 1) * (BOX_W + GAP_X) - GAP_X : 0,
    height: Math.max(0, row * (BOX_H + GAP_Y) - GAP_Y),
    unplaced,
  }
}
