import type { ShapeNode } from '../types'

/**
 * Flowchart layout for the argument map, in either direction.
 *
 * Vertical: the main claim at the top, each argument's answers in the row
 * below it. Leaves take one column each, left to right; a parent sits centred
 * above its children.
 * Horizontal: the main claim on the left, each argument's answers in the
 * column to its right. Leaves take one row each, top to bottom; a parent sits
 * centred beside its children.
 *
 * Either way depth runs along one axis, so a deep argument needs one row (or
 * column) per level. Within a parent, supporting answers come first, then
 * opposing ones, strongest first in each. Pure and dependency-free.
 */

export const BOX_W = 40
export const BOX_H = 18
/** Between one level and the next. */
const DEPTH_GAP = 22
/** Between neighbouring boxes at the same level. */
const CROSS_GAP = { vertical: 6, horizontal: 5 } as const

export type FlowDirection = 'vertical' | 'horizontal'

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
  /** SVG path from the parent's far edge to the child's near edge. */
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

export function layoutFlowchart(shape: ShapeNode[], direction: FlowDirection = 'vertical'): FlowLayout {
  const vertical = direction === 'vertical'
  // Sizes along the depth axis and across it.
  const depthSize = vertical ? BOX_H : BOX_W
  const crossSize = vertical ? BOX_W : BOX_H
  const crossGap = CROSS_GAP[direction]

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
  let leaves = 0
  let deepest = 0

  // Returns the box's centre on the cross axis. The seen-set stops a cycle
  // from looping.
  const place = (n: ShapeNode, level: number): number => {
    seen.add(n.id)
    deepest = Math.max(deepest, level)
    const kids = (children.get(n.id) ?? []).filter((k) => !seen.has(k.id))
    const d = level * (depthSize + DEPTH_GAP)
    let c: number
    if (kids.length === 0) {
      c = leaves * (crossSize + crossGap) + crossSize / 2
      leaves += 1
    } else {
      const centres = kids.map((k) => place(k, level + 1))
      c = (centres[0] + centres[centres.length - 1]) / 2
      const d0 = d + depthSize
      const d1 = (level + 1) * (depthSize + DEPTH_GAP)
      const dm = (d0 + d1) / 2
      kids.forEach((k, i) => {
        const path = vertical
          ? `M ${c} ${d0} V ${dm} H ${centres[i]} V ${d1}`
          : `M ${d0} ${c} H ${dm} V ${centres[i]} H ${d1}`
        edges.push({ from: n.id, to: k.id, d: path })
      })
    }
    const crossStart = c - crossSize / 2
    boxes.push({ node: n, x: vertical ? crossStart : d, y: vertical ? d : crossStart, level })
    return c
  }
  for (const r of roots) place(r, 0)

  unplaced += shape.filter((n) => n.parentId === null || ids.has(n.parentId)).length - seen.size
  const crossExtent = Math.max(0, leaves * (crossSize + crossGap) - crossGap)
  const depthExtent = boxes.length ? (deepest + 1) * (depthSize + DEPTH_GAP) - DEPTH_GAP : 0
  return {
    boxes,
    edges,
    width: vertical ? crossExtent : depthExtent,
    height: vertical ? depthExtent : crossExtent,
    unplaced,
  }
}
