import type { Claim, ShapeNode, StewardshipClaim } from '../types'

/**
 * Turns the editorial Empowered Stewardship argument into the same
 * `ShapeNode[]` the claims API serves, so the site's own argument is drawn by
 * the product's own map — `ArgumentFlowchart` and `ArgumentSunburst` — rather
 * than by a second drawing built for one page.
 *
 * Two fields have no honest source here and are set deliberately:
 *
 * - `impact` is a rating members give a claim. Nobody has rated these, and
 *   `src/lib/impact.ts` records that an unrated claim reads exactly 5, so
 *   every node gets 5. Both drawings then shade every box the same, which is
 *   the truth: this argument carries no impact data. Inventing a spread would
 *   put a ranking on the page that no one voted for, and `layoutFlowchart`
 *   sorts siblings by impact, so a made-up number would also silently reorder
 *   the author's claims.
 * - `mergedInto` and `isHidden` describe moderation, which does not exist
 *   here: no one but the author can write, so nothing can be merged or
 *   removed. null and false are the real values, not placeholders.
 *
 * `depth` is computed from the parent chain rather than authored, so it cannot
 * disagree with `parentId`.
 */

/** A claim whose parent id names nothing in the list. */
export interface ShapeBuild {
  nodes: ShapeNode[]
  /** Claims left out because their parent is missing: drawn nowhere, counted here. */
  dropped: string[]
}

export const UNRATED_IMPACT = 5

export function buildStewardshipShape(claims: StewardshipClaim[]): ShapeBuild {
  const byId = new Map<string, StewardshipClaim>()
  for (const c of claims) byId.set(c.id, c)

  // Walk to the root to find depth. A claim whose chain leaves the list, or
  // loops, is dropped rather than re-parented: a map that silently moves a
  // reply under a different claim misstates who answered whom.
  const depthOf = new Map<string, number>()
  const dropped: string[] = []

  const resolve = (claim: StewardshipClaim): number | null => {
    const seen = new Set<string>()
    const chain: StewardshipClaim[] = []
    let node: StewardshipClaim | undefined = claim
    while (node) {
      const cached = depthOf.get(node.id)
      if (cached !== undefined) {
        let d = cached
        for (let i = chain.length - 1; i >= 0; i -= 1) {
          d += 1
          depthOf.set(chain[i].id, d)
        }
        return depthOf.get(claim.id) ?? null
      }
      if (seen.has(node.id)) return null
      seen.add(node.id)
      if (node.parentId === null) {
        let d = 0
        depthOf.set(node.id, 0)
        for (let i = chain.length - 1; i >= 0; i -= 1) {
          d += 1
          depthOf.set(chain[i].id, d)
        }
        return depthOf.get(claim.id) ?? null
      }
      chain.push(node)
      node = byId.get(node.parentId)
    }
    return null
  }

  const nodes: ShapeNode[] = []
  for (const claim of claims) {
    const depth = resolve(claim)
    if (depth === null) {
      dropped.push(claim.id)
      continue
    }
    nodes.push({
      id: claim.id,
      parentId: claim.parentId,
      side: claim.side,
      depth,
      impact: UNRATED_IMPACT,
      isHidden: false,
      mergedInto: null,
      excerpt: claim.body,
    })
  }
  return { nodes, dropped }
}

/** The claim bodies by id, for the reading panel beside the map. */
export function claimIndex(claims: StewardshipClaim[]): Map<string, StewardshipClaim> {
  return new Map(claims.map((c) => [c.id, c]))
}

/** Direct replies to one claim, supporting first, in the order they were written. */
export function repliesTo(claims: StewardshipClaim[], parentId: string): StewardshipClaim[] {
  const kids = claims.filter((c) => c.parentId === parentId)
  const rank = (c: StewardshipClaim) => (c.side === 'supports' ? 0 : 1)
  return kids.sort((a, b) => rank(a) - rank(b))
}

/** The path from the proposition down to one claim, that claim last. */
export function pathTo(claims: StewardshipClaim[], id: string): StewardshipClaim[] {
  const byId = claimIndex(claims)
  const out: StewardshipClaim[] = []
  const seen = new Set<string>()
  let node = byId.get(id)
  while (node && !seen.has(node.id)) {
    seen.add(node.id)
    out.unshift(node)
    node = node.parentId === null ? undefined : byId.get(node.parentId)
  }
  return out
}

/**
 * One editorial claim as the `Claim` the argument's cards read, so the page
 * draws it with the same ClaimCard and focused-claim card as a community.
 *
 * Every field here has a real value, not a placeholder: nobody has rated these
 * (impact 5, ratingCount 0, the same "unrated" a community's new claim shows);
 * there are no pseudonymous authors (the page's byline names the one author,
 * so the cards carry none, which ClaimCard renders as no byline); nothing is
 * merged or removed; and the dates are '' because the cards never show them.
 */
export function toClaim(claims: StewardshipClaim[], claim: StewardshipClaim): Claim {
  const replies = claims.filter((c) => c.parentId === claim.id)
  return {
    id: claim.id,
    side: claim.side,
    body: claim.body,
    authorPseudonym: null,
    impact: UNRATED_IMPACT,
    ratingCount: 0,
    childSupports: replies.filter((c) => c.side === 'supports').length,
    childOpposes: replies.filter((c) => c.side === 'opposes').length,
    isHidden: false,
    mergedInto: null,
    createdAt: '',
    updatedAt: '',
    myRating: null,
  }
}
