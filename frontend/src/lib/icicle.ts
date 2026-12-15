import type { StewardshipClaim } from '../types'

/**
 * Icicle layout for an argument: depth runs across, and every claim owns a
 * band whose height is the share of the argument that hangs beneath it.
 *
 * Why this and not the flowchart: a flowchart gives every leaf a row of fixed
 * height, so a deep argument grows taller than the page and has to be scrolled
 * or paged. Here the whole argument always fits the box it is given — a band
 * is a proportion, not a pixel count — and depth is reached by zooming rather
 * than by scrolling. Nothing is ever off-screen; the small things are simply
 * small until you go to them.
 *
 * Positions are fractions of the viewport in each axis (0..1), so the caller
 * owns every pixel. `left`/`width` come from depth, `top`/`height` from the
 * leaves underneath. A claim's band always exactly spans its children's bands,
 * which is the property that makes the picture readable, and the one the tests
 * pin.
 *
 * Ordering is the input's own, except that a parent's supporting answers come
 * before its opposing ones. Siblings keep the order they were written in, so
 * a chain of replies reads top to bottom.
 *
 * Pure and dependency-free.
 */

export interface IcicleNode {
  claim: StewardshipClaim
  /** 0 for the proposition. */
  depth: number
  /** Index of the first and last leaf beneath this claim; `a` inclusive, `b` exclusive. */
  a: number
  b: number
  parentId: string | null
  childIds: string[]
}

export interface IcicleBand {
  node: IcicleNode
  /** All four are fractions of the viewport, 0..1. */
  left: number
  top: number
  width: number
  height: number
}

export interface IcicleLayout {
  bands: IcicleBand[]
  /** How many columns the focused view needs; at least 1. */
  columns: number
  /** Leaves beneath the focus; the denominator of every band height. */
  leaves: number
}

/**
 * Index a flat claim list into nodes with depth and leaf spans.
 *
 * Claims whose parent is missing are dropped rather than re-parented: a
 * fragment of an argument is still a true fragment, but an answer moved under
 * a claim it was not answering is a lie about what someone said. The count of
 * what was dropped is returned so a caller can say so.
 */
export interface IcicleIndex {
  byId: Map<string, IcicleNode>
  rootId: string | null
  /** Claims left out because their parent was not in the input. */
  unplaced: number
  /** Deepest depth present; 0 when there is only a proposition. */
  maxDepth: number
}

export function indexClaims(claims: readonly StewardshipClaim[]): IcicleIndex {
  const roots = claims.filter((c) => c.parentId === null)
  const rootId = roots.length > 0 ? roots[0].id : null
  if (rootId === null) {
    return { byId: new Map(), rootId: null, unplaced: claims.length, maxDepth: 0 }
  }

  const present = new Set(claims.map((c) => c.id))
  const childIds = new Map<string, string[]>()
  for (const c of claims) {
    if (c.parentId === null) continue
    if (!present.has(c.parentId)) continue
    const list = childIds.get(c.parentId)
    if (list) list.push(c.id)
    else childIds.set(c.parentId, [c.id])
  }

  // Supporting answers first, then opposing; within each, the order written.
  const byId = new Map<string, StewardshipClaim>(claims.map((c) => [c.id, c]))
  for (const [, list] of childIds) {
    const order = new Map(list.map((id, i) => [id, i]))
    list.sort((x, y) => {
      const sx = byId.get(x)!.side === 'opposes' ? 1 : 0
      const sy = byId.get(y)!.side === 'opposes' ? 1 : 0
      if (sx !== sy) return sx - sy
      return order.get(x)! - order.get(y)!
    })
  }

  const nodes = new Map<string, IcicleNode>()
  let leaf = 0
  let maxDepth = 0

  // Iterative post-order: a claim's span is not known until its children's
  // are, and an argument could in principle be deeper than the call stack.
  const stack: { id: string; depth: number; entered: boolean }[] = [
    { id: rootId, depth: 0, entered: false },
  ]
  const startLeaf = new Map<string, number>()

  while (stack.length > 0) {
    const frame = stack[stack.length - 1]
    const kids = childIds.get(frame.id) ?? []

    if (!frame.entered) {
      frame.entered = true
      startLeaf.set(frame.id, leaf)
      if (frame.depth > maxDepth) maxDepth = frame.depth
      // Pushed in reverse so they are visited in order.
      for (let i = kids.length - 1; i >= 0; i--) {
        stack.push({ id: kids[i], depth: frame.depth + 1, entered: false })
      }
      // A leaf claims one row of its own.
      if (kids.length === 0) leaf += 1
      continue
    }

    stack.pop()
    const a = startLeaf.get(frame.id)!
    nodes.set(frame.id, {
      claim: byId.get(frame.id)!,
      depth: frame.depth,
      a,
      b: Math.max(leaf, a + 1),
      parentId: byId.get(frame.id)!.parentId,
      childIds: kids,
    })
  }

  return { byId: nodes, rootId, unplaced: claims.length - nodes.size, maxDepth }
}

/** The chain from the proposition down to `id`, proposition first, `id` last. */
export function ancestry(index: IcicleIndex, id: string): IcicleNode[] {
  const chain: IcicleNode[] = []
  const seen = new Set<string>()
  let cursor: string | null = id
  while (cursor !== null) {
    if (seen.has(cursor)) break
    seen.add(cursor)
    const node: IcicleNode | undefined = index.byId.get(cursor)
    if (!node) break
    chain.push(node)
    cursor = node.parentId
  }
  return chain.reverse()
}

/** Every claim at or beneath `id`, in drawing order. */
export function subtree(index: IcicleIndex, id: string): IcicleNode[] {
  const out: IcicleNode[] = []
  const stack = [id]
  while (stack.length > 0) {
    const node = index.byId.get(stack.pop()!)
    if (!node) continue
    out.push(node)
    for (let i = node.childIds.length - 1; i >= 0; i--) stack.push(node.childIds[i])
  }
  return out
}

/**
 * Lay out the view focused on `focusId`: that claim's subtree, rescaled so it
 * fills the viewport in both axes.
 *
 * Zooming is only ever a change of scale. Nothing is added, removed or
 * reordered, so a band that was above another stays above it — which is what
 * lets someone zoom in, read, and zoom back out without losing their place.
 */
export function layoutIcicle(index: IcicleIndex, focusId: string): IcicleLayout {
  const focus = index.byId.get(focusId)
  if (!focus) return { bands: [], columns: 1, leaves: 0 }

  const nodes = subtree(index, focusId)
  let deepest = focus.depth
  for (const n of nodes) if (n.depth > deepest) deepest = n.depth

  const columns = deepest - focus.depth + 1
  const leaves = Math.max(1, focus.b - focus.a)

  const bands = nodes.map((node) => ({
    node,
    left: (node.depth - focus.depth) / columns,
    width: 1 / columns,
    top: (node.a - focus.a) / leaves,
    height: (node.b - node.a) / leaves,
  }))

  return { bands, columns, leaves }
}

/**
 * How many claims hang beneath this one, the claim itself not counted.
 * The number a band is standing in for when it is too small to read.
 */
export function weightOf(index: IcicleIndex, id: string): number {
  return Math.max(0, subtree(index, id).length - 1)
}
