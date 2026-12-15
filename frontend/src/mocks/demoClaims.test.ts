import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { demoClaimResponse, demoClaimWrite, isDemoClaimPath } from './demoClaims'
// The real path builder, not a second copy of it: the fixture and the hook
// agreeing on a query parameter is exactly the kind of cross-file contract
// C1 broke, and no test compared the two files then either.
import { claimNodePath, columnPagePath } from '../hooks/useClaims'
import type { ClaimNode, ClaimNodeMeta, ShapeNode } from '../types'

// The uuid shape `useFocusedClaim` validates `?claim=` against, and the one the
// API's own route guards use. Copied rather than imported so this test keeps
// checking the real contract even if the hook's constant is renamed or moved.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Taken from the fixture, not pinned to one id. The tree this module serves is
// the demo's CONTENT and gets rewritten; every test below is about its SHAPE.
// Pinning turned one content change into nine failures that said nothing about
// what had broken.
const SHAPE = (demoClaimResponse('/api/communities/demo/claims/shape') as { data: ShapeNode[] }).data
const ROOT = SHAPE.find((n) => n.parentId === null)!.id

function node(path: string): ClaimNode {
  const body = demoClaimResponse(path) as { data: ClaimNode } | null | undefined
  if (!body || !('data' in body)) throw new Error(`no demo response for ${path}`)
  return body.data
}

describe('the demo tree is navigable through the real code path', () => {
  // Regression. Every id here used to read "demo-claim-s1", which is clear to a
  // human and rejected by the uuid validator on `?claim=`. So in demo mode every
  // zoom-in click landed on "the claim you asked for is not available" and
  // bounced to the root: the one escape hatch for the undeployed API could not
  // be navigated at all. The hook's tests could not catch it, because they build
  // their own uuid-shaped ids rather than using this fixture.
  it('gives every claim an id that survives the ?claim= validator', () => {
    const root = node(`/api/claims/${ROOT}`)
    const seen = new Set<string>()

    const check = (id: string, where: string) => {
      expect(id, `${where} is not uuid-shaped, so ?claim=${id} would be rejected`).toMatch(UUID)
      seen.add(id)
    }

    check(root.claim.id, 'the root claim')
    for (const c of [...root.supports, ...root.opposes]) {
      check(c.id, `a child of the root (${c.body.slice(0, 24)}…)`)
      if (c.mergedInto !== null) check(c.mergedInto, 'a merge target')
    }
    for (const step of root.breadcrumb) check(step.id, 'a breadcrumb step')

    expect(seen.size).toBeGreaterThan(1)
  })

  it('gives every node of the shape an id and parentId that survive it too', () => {
    const body = demoClaimResponse(`/api/communities/${ROOT}/claims/shape`) as {
      data: ShapeNode[]
    }
    expect(body.data.length).toBeGreaterThan(1)
    for (const n of body.data) {
      expect(n.id).toMatch(UUID)
      if (n.parentId !== null) expect(n.parentId).toMatch(UUID)
      if (n.mergedInto !== null) expect(n.mergedInto).toMatch(UUID)
    }
  })

  it('serves a child claim by its own id, which is what a zoom-in does', () => {
    const child = node(`/api/claims/${ROOT}`).supports[0]
    expect(isDemoClaimPath(`/api/claims/${child.id}`)).toBe(true)
    expect(node(`/api/claims/${child.id}`).claim.id).toBe(child.id)
  })
})

describe('the demo tree says nothing per-caller', () => {
  it('shows no claim as rated by whoever opened it', () => {
    // This module answers every caller identically, so a non-null myRating
    // here is a rating attributed to a reader who never gave it.
    const root = node(`/api/claims/${ROOT}`)
    for (const c of [root.claim, ...root.supports, ...root.opposes]) {
      expect(c.myRating, `${c.id} carries a rating nobody gave`).toBeNull()
    }
  })

  it('uses the header prefix CLAUDE.md names, so a grep for it finds this file', () => {
    const source = readFileSync(join(process.cwd(), 'src/mocks/demoClaims.ts'), 'utf8')
    expect(source.startsWith('// Stands in for: GET /api/claims/:id — not yet served by the API')).toBe(
      true,
    )
  })
})

describe('the demo tree pages a column the way the route does', () => {
  const nextPage = (cursor: string) => columnPagePath(claimNodePath(ROOT), 'supports', cursor)

  function meta(path: string) {
    const body = demoClaimResponse(path) as { meta: ClaimNodeMeta }
    return body.meta
  }

  // Without this the feature is unreachable before the API is deployed: the
  // live route pages at 20, and the whole demo tree is smaller than that.
  it('leaves the lowest-rated supporting arguments behind a cursor', () => {
    const first = node(`/api/claims/${ROOT}`)
    const page = meta(`/api/claims/${ROOT}`)
    expect(page.supports.hasMore).toBe(true)
    expect(page.supports.cursor).not.toBeNull()
    // Impact leads the sort, so page one is the top of the column and the rest
    // is what a client ignoring the cursor would drop.
    const impacts = first.supports.map((c) => c.impact)
    expect([...impacts].sort((a, b) => b - a)).toEqual(impacts)
    expect(first.supports.length).toBeLessThan(first.claim.childSupports)
  })

  it('advances only the side whose cursor was sent', () => {
    const cursor = meta(`/api/claims/${ROOT}`).supports.cursor!
    const first = node(`/api/claims/${ROOT}`)
    const second = node(nextPage(cursor))

    const firstIds = first.supports.map((c) => c.id)
    const secondIds = second.supports.map((c) => c.id)
    expect(secondIds.length).toBeGreaterThan(0)
    expect(secondIds.filter((id) => firstIds.includes(id))).toEqual([])
    expect(meta(nextPage(cursor)).supports.hasMore).toBe(
      false,
    )

    // The opposing column of that same response is page one over again, which
    // is exactly why the client keeps only the side it asked to advance.
    expect(second.opposes.map((c) => c.id)).toEqual(first.opposes.map((c) => c.id))
  })

  it('together, the pages are the whole side and nothing twice', () => {
    const root = node(`/api/claims/${ROOT}`)
    const cursor = meta(`/api/claims/${ROOT}`).supports.cursor!
    const rest = node(nextPage(cursor))
    const ids = [...root.supports, ...rest.supports].map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toHaveLength(root.claim.childSupports)
  })
})

// The demo writes mutate the module's in-memory tree, so they run last.
const W_ROOT = ROOT
// A rated supporting child of the root: the rating test needs one that already
// has a count to leave alone.
const W_CHILD = SHAPE.find((n) => n.parentId === ROOT && n.side === 'supports')!.id

type NodeBody = {
  data: { claim: { childOpposes: number }; opposes: { id: string; body: string }[] }
}

describe('demo claim writes', () => {
  it('adds an argument under its parent, on the side picked, and the tree shows it', () => {
    const before = (demoClaimResponse(`/api/claims/${W_ROOT}`) as NodeBody).data.claim.childOpposes
    const res = demoClaimWrite(`/api/claims/${W_ROOT}/children`, 'POST', {
      side: 'opposes',
      body: '  A demo reply.  ',
    })
    expect(res?.ok).toBe(true)
    const node = demoClaimResponse(`/api/claims/${W_ROOT}`) as NodeBody
    expect(node.data.claim.childOpposes).toBe(before + 1)

    // Across every page, not just the first. A new argument is unrated, impact
    // leads the column sort, and the root's opposing side is longer than one
    // page — so the reply just posted can legitimately land on page two. Looking
    // only at page one asserted that the column was short, not that the write
    // landed.
    const bodies: string[] = []
    let path = `/api/claims/${W_ROOT}`
    for (let guard = 0; guard < 20; guard++) {
      const page = demoClaimResponse(path) as NodeBody & { meta: ClaimNodeMeta }
      bodies.push(...page.data.opposes.map((c) => c.body))
      const next = page.meta.opposes.cursor
      if (!next || !page.meta.opposes.hasMore) break
      path = columnPagePath(claimNodePath(W_ROOT), 'opposes', next)
    }
    expect(bodies).toContain('A demo reply.')
  })

  it('refuses an argument with no side or no text', () => {
    expect(demoClaimWrite(`/api/claims/${W_ROOT}/children`, 'POST', { body: 'x' })).toMatchObject({ ok: false, status: 400 })
    expect(demoClaimWrite(`/api/claims/${W_ROOT}/children`, 'POST', { side: 'supports', body: ' ' })).toMatchObject({ ok: false, status: 400 })
  })

  it('answers 404 for a parent that is not in the demo tree', () => {
    expect(
      demoClaimWrite('/api/claims/dddddddd-dddd-4ddd-8ddd-999999999999/children', 'POST', { side: 'supports', body: 'x' }),
    ).toMatchObject({ ok: false, status: 404 })
  })

  it('counts a rating once and leaves impact to the server', () => {
    const first = demoClaimWrite(`/api/claims/${W_CHILD}/rating`, 'PUT', { rating: 8 }) as {
      ok: true
      data: { data: { impact: number; ratingCount: number } }
    }
    const again = demoClaimWrite(`/api/claims/${W_CHILD}/rating`, 'PUT', { rating: 3 }) as typeof first
    expect(again.data.data.ratingCount).toBe(first.data.data.ratingCount)
    expect(again.data.data.impact).toBe(first.data.data.impact)
  })

  it('leaves paths it does not write alone', () => {
    expect(demoClaimWrite(`/api/claims/${W_ROOT}`, 'PATCH', { body: 'x' })).toBeUndefined()
  })
})
