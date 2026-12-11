import type { ShapeNode } from '../types'

/** "Supporting argument: <excerpt>" — how the maps name a node to a reader. */
export function describeNode(n: ShapeNode): string {
  const kind = n.side === null ? 'Main claim' : n.side === 'supports' ? 'Supporting argument' : 'Opposing argument'
  if (n.isHidden || n.excerpt === '') return `${kind}: removed`
  return n.excerpt ? `${kind}: ${n.excerpt}` : kind
}
