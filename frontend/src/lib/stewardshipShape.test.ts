import { describe, it, expect } from 'vitest'
import type { StewardshipClaim } from '../types'
import {
  UNRATED_IMPACT,
  buildStewardshipShape,
  claimIndex,
  pathTo,
  repliesTo,
} from './stewardshipShape'
import { stewardshipClaims, STEWARDSHIP_PROPOSITION_ID } from '../content/stewardshipArgument'
import { layoutFlowchart } from './flowchart'
import { layoutSunburst } from './sunburst'

function claim(id: string, parentId: string | null, side: StewardshipClaim['side'], body = id): StewardshipClaim {
  return { id, parentId, side, body }
}

describe('buildStewardshipShape', () => {
  it('computes depth from the parent chain rather than trusting an authored number', () => {
    const { nodes } = buildStewardshipShape([
      claim('a', null, null),
      claim('a-1', 'a', 'supports'),
      claim('a-1-1', 'a-1', 'opposes'),
    ])
    expect(nodes.map((n) => [n.id, n.depth])).toEqual([
      ['a', 0],
      ['a-1', 1],
      ['a-1-1', 2],
    ])
  })

  it('computes depth for a claim written before its parent', () => {
    // Order in the file is editorial, not structural.
    const { nodes } = buildStewardshipShape([
      claim('a-1-1', 'a-1', 'opposes'),
      claim('a-1', 'a', 'supports'),
      claim('a', null, null),
    ])
    const depths = new Map(nodes.map((n) => [n.id, n.depth]))
    expect(depths.get('a')).toBe(0)
    expect(depths.get('a-1')).toBe(1)
    expect(depths.get('a-1-1')).toBe(2)
  })

  it('drops a claim whose parent is missing instead of re-parenting it', () => {
    const { nodes, dropped } = buildStewardshipShape([
      claim('a', null, null),
      claim('orphan', 'nowhere', 'supports'),
    ])
    expect(nodes.map((n) => n.id)).toEqual(['a'])
    expect(dropped).toEqual(['orphan'])
  })

  it('drops a cycle rather than looping forever', () => {
    const { nodes, dropped } = buildStewardshipShape([
      claim('a', null, null),
      claim('x', 'y', 'supports'),
      claim('y', 'x', 'opposes'),
    ])
    expect(nodes.map((n) => n.id)).toEqual(['a'])
    expect(dropped.sort()).toEqual(['x', 'y'])
  })

  it('marks every claim unrated, because nobody has rated them', () => {
    const { nodes } = buildStewardshipShape(stewardshipClaims)
    expect(new Set(nodes.map((n) => n.impact))).toEqual(new Set([UNRATED_IMPACT]))
  })

  it('keeps the written order of siblings, since equal impact cannot reorder them', () => {
    // layoutFlowchart sorts siblings by side then impact. With one impact
    // value the sort is stable, so the author's order survives. A spread of
    // invented impacts would silently rank the claims.
    const { nodes } = buildStewardshipShape(stewardshipClaims)
    const kids = nodes.filter((n) => n.parentId === STEWARDSHIP_PROPOSITION_ID)
    const laidOut = layoutFlowchart(nodes)
      .boxes.filter((b) => b.node.parentId === STEWARDSHIP_PROPOSITION_ID)
      .map((b) => b.node.id)
    const expected = [
      ...kids.filter((n) => n.side === 'supports').map((n) => n.id),
      ...kids.filter((n) => n.side === 'opposes').map((n) => n.id),
    ]
    expect(laidOut.sort()).toEqual(expected.sort())
  })

  it('claims no moderation state, because no one but the author can write here', () => {
    const { nodes } = buildStewardshipShape(stewardshipClaims)
    expect(nodes.every((n) => n.isHidden === false)).toBe(true)
    expect(nodes.every((n) => n.mergedInto === null)).toBe(true)
  })

  it('carries the claim body as the excerpt, so the map can name what it draws', () => {
    const { nodes } = buildStewardshipShape(stewardshipClaims)
    const root = nodes.find((n) => n.id === STEWARDSHIP_PROPOSITION_ID)!
    expect(root.excerpt).toBe(claimIndex(stewardshipClaims).get(STEWARDSHIP_PROPOSITION_ID)!.body)
    expect(nodes.every((n) => typeof n.excerpt === 'string' && n.excerpt.length > 0)).toBe(true)
  })
})

describe('the published argument, through the product’s own layouts', () => {
  const { nodes, dropped } = buildStewardshipShape(stewardshipClaims)

  it('has one proposition and no orphans', () => {
    expect(dropped).toEqual([])
    expect(nodes.filter((n) => n.parentId === null).map((n) => n.id)).toEqual([
      STEWARDSHIP_PROPOSITION_ID,
    ])
  })

  it('draws every claim in the flowchart', () => {
    const layout = layoutFlowchart(nodes)
    expect(layout.unplaced).toBe(0)
    expect(layout.boxes).toHaveLength(nodes.length)
    expect(layout.boxes.map((b) => b.node.id).sort()).toEqual(nodes.map((n) => n.id).sort())
  })

  it('draws every claim in the sunburst', () => {
    const layout = layoutSunburst(nodes)
    expect(layout.root).not.toBeNull()
    expect(layout.unplaced).toBe(0)
    // Every claim but the proposition, which is the core rather than an arc.
    expect(layout.arcs).toHaveLength(nodes.length - 1)
  })
})

describe('reading helpers', () => {
  const claims = [
    claim('a', null, null),
    claim('a-o', 'a', 'opposes'),
    claim('a-s', 'a', 'supports'),
    claim('a-s-1', 'a-s', 'supports'),
  ]

  it('puts supporting replies before opposing ones', () => {
    expect(repliesTo(claims, 'a').map((c) => c.id)).toEqual(['a-s', 'a-o'])
  })

  it('reports no replies for a leaf', () => {
    expect(repliesTo(claims, 'a-s-1')).toEqual([])
  })

  it('walks the chain back to the proposition, deepest last', () => {
    expect(pathTo(claims, 'a-s-1').map((c) => c.id)).toEqual(['a', 'a-s', 'a-s-1'])
  })

  it('returns just the proposition for the proposition', () => {
    expect(pathTo(claims, 'a').map((c) => c.id)).toEqual(['a'])
  })

  it('stops on a cycle instead of looping', () => {
    const looped = [claim('x', 'y', 'supports'), claim('y', 'x', 'opposes')]
    expect(pathTo(looped, 'x').map((c) => c.id)).toEqual(['y', 'x'])
  })
})
