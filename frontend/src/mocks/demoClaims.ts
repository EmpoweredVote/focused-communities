// Stands in for: GET /api/claims/:id — not yet served by the API
// Also stands in for: GET /api/communities/:id/claims/root,
// GET /api/communities/:id/claims/shape, GET /api/claims/:id/edits.
// The claims API is built but unpushed, so every one of those paths 404s
// against the live public API today.
//
// Opt-in, dev only: `VITE_DEMO_CLAIMS=1 npm run dev`. Communities, stances and
// seasons stay live; writes to claim routes are off. Everything here is
// synthetic and says so: every author is a "Demo" pseudonym and every id starts
// with the all-d prefix below. Never add real people, quotes, figures or
// account data.
//
// ## What the tree argues about, and why this one
//
// A single proposition — that this organization should amend its bylaws to sell
// goods, services or user data — with four revenue lines pulled apart into their
// own branches and a principle layer that answers all four the same way. It runs
// six levels and 75 claims, which is the point: production's trees are a bare
// root, and nothing shorter exercises a column that pages, a trail that folds, or
// an indent spent down to its last full step. The argument is written straight, both
// sides, because a demo tree full of filler teaches the shape of filler.
//
// Authored by one person arguing against their own proposal, which is why every
// claim carries the same pseudonym. The real version of this belongs to a real
// account; a mock may not name one, so it does not.
//
// 🔴 EVERY ID MUST BE UUID-SHAPED. These ids travel through `?claim=`, and
// useFocusedClaim validates that parameter against the same uuid shape the API
// does — so a readable id like "demo-claim-s1" is REJECTED, and every zoom-in
// click in demo mode lands on the "not available" notice and bounces to the
// root. That made the one escape hatch for the undeployed API unnavigable, and
// the hook's own tests could not see it because they use uuid-shaped ids.
// `dddddddd-dddd-4ddd-8ddd-…` keeps them unmistakably synthetic while passing
// the validator; the trailing digits carry the old readable labels.
import type {
  BreadcrumbItem,
  Claim,
  ClaimEdit,
  ClaimNode,
  ClaimNodeMeta,
  ColumnPage,
  ShapeNode,
} from '../types'

const daysAgo = (d: number, h = 0) =>
  new Date(Date.now() - (d * 24 + h) * 3600_000).toISOString()

interface DemoClaim extends Claim {
  parentId: string | null
}

// myRating is null on every claim here and must stay null. It is the one
// per-caller field, and this module answers every caller identically — a
// non-null value would show one of these as "your rating" to whoever opens the
// demo, which is the single shape of bug the rest of this branch is most
// careful about.
const base = {
  isHidden: false,
  mergedInto: null,
  createdAt: daysAgo(10),
  updatedAt: daysAgo(10),
  myRating: null,
}

const claims: DemoClaim[] = [
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    parentId: null,
    side: null,
    body:
      'Empowered Vote should alter its bylaws so it can sell goods, services, or user data to make a profit and become financially sustainable.',
    authorPseudonym: null,
    impact: 5,
    ratingCount: 0,
    childSupports: 4,
    childOpposes: 5,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0002',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'opposes',
    body:
      'The proposition names three revenue lines; the bylaw bars four. Subscriptions are missing, and they are the line a platform like this would reach for first.',
    authorPseudonym: 'Demo Founder',
    impact: 4.8,
    ratingCount: 4,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0003',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'supports',
    body:
      'Selling goods is a proven nonprofit revenue line that touches nobody\'s participation: merchandise, printed guides and books fund organizations without anyone\'s data or deliberation being the product.',
    authorPseudonym: 'Demo Founder',
    impact: 7.9,
    ratingCount: 5,
    childSupports: 2,
    childOpposes: 4,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0004',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0003',
    side: 'supports',
    body:
      'Museum shops, public radio merchandise and university presses fund mission work at scale. The model is ordinary and legible to donors.',
    authorPseudonym: 'Demo Founder',
    impact: 7.9,
    ratingCount: 9,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0005',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0003',
    side: 'supports',
    body:
      'Of the four revenue lines this one has least contact with the platform. Nothing a member says or does feeds it.',
    authorPseudonym: 'Demo Founder',
    impact: 7.9,
    ratingCount: 10,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0006',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0003',
    side: 'opposes',
    body:
      'It still changes the relationship. A member who is also a customer has been handed a second role, and the organization now has a reason to care which one they are in.',
    authorPseudonym: 'Demo Founder',
    impact: 8.1,
    ratingCount: 7,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0007',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0003',
    side: 'opposes',
    body:
      'At this organization\'s scale the margin on merchandise would not cover the staff time to run it.',
    authorPseudonym: 'Demo Founder',
    impact: 8,
    ratingCount: 8,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0008',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0003',
    side: 'opposes',
    body:
      'A storefront is the thin end. Once fulfilment and a payment relationship exist, the next proposal arrives with its infrastructure already built.',
    authorPseudonym: 'Demo Founder',
    impact: 8.1,
    ratingCount: 7,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0009',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'supports',
    body:
      'Selling services monetizes expertise the organization already has and currently gives away: facilitation, training, and licensing the method to civic groups, districts and newsrooms.',
    authorPseudonym: 'Demo Founder',
    impact: 4.9,
    ratingCount: 13,
    childSupports: 2,
    childOpposes: 4,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0010',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0009',
    side: 'supports',
    body:
      'The expertise is already being given away. Declining to charge for it is a standing subsidy to the institutions most able to pay.',
    authorPseudonym: 'Demo Founder',
    impact: 4.9,
    ratingCount: 11,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0011',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0009',
    side: 'supports',
    body:
      'Institutional buyers can pay where individuals cannot, which is what keeps the platform free for the people it was built for.',
    authorPseudonym: 'Demo Founder',
    impact: 4.9,
    ratingCount: 9,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0012',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0009',
    side: 'opposes',
    body:
      'A client is not a member. Attention follows the party that pays, and that party is often an institution the community is arguing about.',
    authorPseudonym: 'Demo Founder',
    impact: 7.6,
    ratingCount: 14,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0013',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0009',
    side: 'opposes',
    body:
      'Services compete with the product for one small team. Every hour sold is an hour not spent on the platform.',
    authorPseudonym: 'Demo Founder',
    impact: 7.6,
    ratingCount: 13,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0014',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0009',
    side: 'opposes',
    body:
      'The organization would be selling its neutrality as a credential while holding contracts with parties to the disputes it hosts. The conflict does not need anyone to act on it to do its damage.',
    authorPseudonym: 'Demo Founder',
    impact: 7.6,
    ratingCount: 2,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0015',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'supports',
    body:
      'A paid tier funds the platform directly from the people who value it, with no outside buyer involved and nothing leaving the organization.',
    authorPseudonym: 'Demo Founder',
    impact: 4.5,
    ratingCount: 11,
    childSupports: 2,
    childOpposes: 3,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0016',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0015',
    side: 'supports',
    body:
      'The incentive is the best aligned of the four: the organization is paid to make the tool better for the people actually using it.',
    authorPseudonym: 'Demo Founder',
    impact: 7.6,
    ratingCount: 9,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0017',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0015',
    side: 'supports',
    body:
      'It is the standard model for tools that survive without advertising, and asks nothing of anyone who does not want to pay.',
    authorPseudonym: 'Demo Founder',
    impact: 7.6,
    ratingCount: 11,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0018',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0015',
    side: 'opposes',
    body:
      'It tiers deliberation. A platform for shared solutions where some participants have bought better standing is no longer shared.',
    authorPseudonym: 'Demo Founder',
    impact: 7.4,
    ratingCount: 5,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0019',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0015',
    side: 'opposes',
    body:
      'Whatever sits in the paid tier becomes the thing the organization is paid to keep out of the free tier.',
    authorPseudonym: 'Demo Founder',
    impact: 7.4,
    ratingCount: 4,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0020',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0015',
    side: 'opposes',
    body:
      'The people least able to pay are disproportionately those whose positions are least represented, so the cost lands where the platform most needs voices.',
    authorPseudonym: 'Demo Founder',
    impact: 7.5,
    ratingCount: 2,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'supports',
    body:
      'Opinion data at this resolution is valuable to campaigns, researchers and media, and selling it is the fastest route to sustainability available.',
    authorPseudonym: 'Demo Founder',
    impact: 7.9,
    ratingCount: 6,
    childSupports: 3,
    childOpposes: 5,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0022',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    side: 'supports',
    body:
      'It is by far the most profitable of the four. Nothing else closes the gap on a comparable timescale.',
    authorPseudonym: 'Demo Founder',
    impact: 3.5,
    ratingCount: 13,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0023',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    side: 'supports',
    body:
      'Research on how people actually move between positions would be a genuine public good.',
    authorPseudonym: 'Demo Founder',
    impact: 3.5,
    ratingCount: 14,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0024',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    side: 'supports',
    body:
      'Consent can be required, granular and revocable, so no individual\'s data moves without their explicit say.',
    authorPseudonym: 'Demo Founder',
    impact: 3.4,
    ratingCount: 13,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0025',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    side: 'opposes',
    body:
      'It makes the community the product. Every other line sells something the organization makes; this one sells what its members are.',
    authorPseudonym: 'Demo Founder',
    impact: 3.6,
    ratingCount: 3,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0026',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    side: 'opposes',
    body:
      'It changes what people say. Someone who knows their reasoning is for sale reasons differently, so the map degrades at the moment it becomes valuable.',
    authorPseudonym: 'Demo Founder',
    impact: 3.6,
    ratingCount: 14,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0027',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    side: 'opposes',
    body:
      'The buyers able to pay most are the parties with most at stake in the outcome. Revenue is highest exactly where the conflict is worst.',
    authorPseudonym: 'Demo Founder',
    impact: 3.6,
    ratingCount: 2,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0028',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    side: 'opposes',
    body:
      'Consent from someone who wants to take part is not freely given. The choice offered is participate on these terms or do not participate.',
    authorPseudonym: 'Demo Founder',
    impact: 3.6,
    ratingCount: 13,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0029',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0021',
    side: 'opposes',
    body:
      'The public-good argument needs no buyer. Aggregate research can be published rather than sold.',
    authorPseudonym: 'Demo Founder',
    impact: 3.6,
    ratingCount: 14,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0030',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'opposes',
    body:
      'Each of these treats the community as a source of revenue rather than the people the organization exists to serve. Whenever money and service point different ways the organization now has to choose, and before this it did not.',
    authorPseudonym: 'Demo Founder',
    impact: 6.6,
    ratingCount: 7,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0031',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'opposes',
    body:
      'The platform exists to find shared solutions. A commercial incentive optimizes for what sells, and what sells in civic media is conflict.',
    authorPseudonym: 'Demo Founder',
    impact: 6.6,
    ratingCount: 5,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0032',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'opposes',
    body:
      'The prohibition is the commitment. A promise the organization can revise when money is short was never a commitment, and the Guardians Council and its golden share exist because this argument was anticipated.',
    authorPseudonym: 'Demo Founder',
    impact: 6.6,
    ratingCount: 7,
    childSupports: 1,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0033',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0032',
    side: 'supports',
    body:
      'The question is not whether this proposal is prudent. It is whether this is the kind of organization that keeps a commitment when keeping it is expensive.',
    authorPseudonym: 'Demo Founder',
    impact: 7.4,
    ratingCount: 11,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0034',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0001',
    side: 'opposes',
    body:
      'Financial sustainability is real, and this proposal answers it by spending the one asset the organization cannot rebuild: being the party in the room with nothing to sell.',
    authorPseudonym: 'Demo Founder',
    impact: 6.5,
    ratingCount: 5,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0035',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0034',
    side: 'opposes',
    body:
      'This says where the money should not come from. It does not say where it should, and one of donations, grants, dues or unrelated earned income still has to be made to work.',
    authorPseudonym: 'Demo Founder',
    impact: 3.7,
    ratingCount: 9,
    childSupports: 3,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0036',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0004',
    side: 'opposes',
    body:
      'Those organizations sell objects about their mission to visitors. This one would be selling to the people whose disagreement is the thing being hosted, which is a different relationship wearing the same clothes.',
    authorPseudonym: 'Demo Founder',
    impact: 7.1,
    ratingCount: 13,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0037',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0036',
    side: 'opposes',
    body:
      'A tote bag does not create a relationship. Treating a mug as a conflict of interest sets a standard no organization on earth meets.',
    authorPseudonym: 'Demo Founder',
    impact: 5.6,
    ratingCount: 2,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0038',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0037',
    side: 'opposes',
    body:
      'The conflict is not in the mug, it is in the line item. Once merchandise is a budget line somebody is accountable for growing it, and the only audience to grow it against is the membership.',
    authorPseudonym: 'Demo Founder',
    impact: 5.7,
    ratingCount: 10,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0039',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0007',
    side: 'opposes',
    body:
      'Margin is not the test. A small, legible revenue line nobody objects to is worth more as proof the organization can earn than it is as money.',
    authorPseudonym: 'Demo Founder',
    impact: 4.7,
    ratingCount: 2,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0040',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0039',
    side: 'opposes',
    body:
      'Proof bought with staff time the platform needed is not proof. It is a detour with a receipt.',
    authorPseudonym: 'Demo Founder',
    impact: 5,
    ratingCount: 0,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0041',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0008',
    side: 'opposes',
    body:
      'A slope is an argument for a handrail, not against the step. Amend the goods clause alone and leave the bars on services, subscriptions and data exactly where they are.',
    authorPseudonym: 'Demo Founder',
    impact: 6.4,
    ratingCount: 11,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0042',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0041',
    side: 'opposes',
    body:
      'A bylaw amended once for revenue is a bylaw that can be amended again for revenue. What moves is not the clause, it is the demonstration that the clause moves.',
    authorPseudonym: 'Demo Founder',
    impact: 5.6,
    ratingCount: 11,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0043',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0042',
    side: 'opposes',
    body:
      'Then nothing can ever be amended, which is not what the Guardians Council was built to do. The golden share exists to judge amendments, not to forbid the category.',
    authorPseudonym: 'Demo Founder',
    impact: 5.5,
    ratingCount: 3,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0044',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0011',
    side: 'opposes',
    body:
      'Cross-subsidy holds only while the free side is what the institution is buying access to. The moment it is not, the free side is a cost centre.',
    authorPseudonym: 'Demo Founder',
    impact: 5,
    ratingCount: 0,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0045',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0012',
    side: 'opposes',
    body:
      'Every funder is already a party with interests. Foundations have programs, preferences and theories of change. A paying client is at least explicit about what it wants.',
    authorPseudonym: 'Demo Founder',
    impact: 6.1,
    ratingCount: 3,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0046',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0045',
    side: 'opposes',
    body:
      'A grant is awarded for work already defined. A contract defines the work. That is a difference in who sets the agenda, and it is not a small one.',
    authorPseudonym: 'Demo Founder',
    impact: 4,
    ratingCount: 14,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0047',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0014',
    side: 'opposes',
    body:
      'Then take clients only from outside the disputes the platform hosts: train facilitators, license the method to a university. The conflict is a function of who buys, not of selling.',
    authorPseudonym: 'Demo Founder',
    impact: 8,
    ratingCount: 3,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0048',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0047',
    side: 'opposes',
    body:
      'Who buys stops being controllable once the revenue is needed. A rule that holds in a good year is tested in a bad one, and the bad year is when the wrong client calls.',
    authorPseudonym: 'Demo Founder',
    impact: 8.2,
    ratingCount: 5,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0049',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0048',
    side: 'opposes',
    body:
      'That condemns every policy, since every policy is tested when keeping it is inconvenient. The answer is to put the limit somewhere it cannot be waived in the bad year, which is what a bylaw is for.',
    authorPseudonym: 'Demo Founder',
    impact: 8.2,
    ratingCount: 9,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0050',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0018',
    side: 'opposes',
    body:
      'Not if the paid tier holds nothing deliberative: no extra weight, no earlier access, no larger voice. A supporter badge and analytics on your own account tier nothing.',
    authorPseudonym: 'Demo Founder',
    impact: 5.2,
    ratingCount: 9,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0051',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0050',
    side: 'opposes',
    body:
      'A tier that includes nothing is a donation wearing a subscription\'s name, and donations are already open. Either it is worth paying for, in which case it is inside the deliberation, or it is not.',
    authorPseudonym: 'Demo Founder',
    impact: 6.2,
    ratingCount: 6,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0052',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0051',
    side: 'opposes',
    body:
      'Donations and dues are not the same instrument. Recurring revenue is the difference between a budget and a hope, and whether the bylaw bars dues is a question nobody has actually answered.',
    authorPseudonym: 'Demo Founder',
    impact: 6.6,
    ratingCount: 4,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0053',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0020',
    side: 'opposes',
    body:
      'Fee waivers are standard, cheap to administer, and every subscription business runs them.',
    authorPseudonym: 'Demo Founder',
    impact: 4.5,
    ratingCount: 13,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0054',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0053',
    side: 'opposes',
    body:
      'A waiver is a means test. Asking somebody to declare hardship before they may take part is a worse ask than the fee was.',
    authorPseudonym: 'Demo Founder',
    impact: 5,
    ratingCount: 0,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0055',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0025',
    side: 'opposes',
    body:
      'Aggregate data about positions is not the people holding them. De-identification is a real technique, not a fig leaf.',
    authorPseudonym: 'Demo Founder',
    impact: 5.9,
    ratingCount: 9,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0056',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0055',
    side: 'opposes',
    body:
      'At this resolution, a named community with a small membership and a position on one specific proposal, de-identification is a claim that gets weaker every year, and the organization would be making it about its own members.',
    authorPseudonym: 'Demo Founder',
    impact: 3.6,
    ratingCount: 13,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0057',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0026',
    side: 'opposes',
    body:
      'Only if members know, and disclosure would be required anyway. Platforms whose data is openly for sale still get plenty out of their users.',
    authorPseudonym: 'Demo Founder',
    impact: 5,
    ratingCount: 0,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0058',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0057',
    side: 'opposes',
    body:
      'They get volume, not candour. This platform\'s entire output is the quality of what somebody is willing to say at the moment they suspect they are wrong.',
    authorPseudonym: 'Demo Founder',
    impact: 6.5,
    ratingCount: 14,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0059',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0027',
    side: 'opposes',
    body:
      'Sell only to accredited researchers under a use licence. The commercial buyers are the problem; the researchers are not.',
    authorPseudonym: 'Demo Founder',
    impact: 6.9,
    ratingCount: 7,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0060',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0059',
    side: 'opposes',
    body:
      'Research licensing does not close the gap, and closing the gap fast was the whole case for this branch. Keep the researchers and the revenue argument disappears; keep the revenue and researchers are not who is paying.',
    authorPseudonym: 'Demo Founder',
    impact: 6.4,
    ratingCount: 4,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0061',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0060',
    side: 'opposes',
    body:
      'Then say it plainly: this branch survives only as a commercial sale. That is worth stating, because it is the version the bylaw bars and the version the decision is actually about.',
    authorPseudonym: 'Demo Founder',
    impact: 8.2,
    ratingCount: 5,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0062',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0030',
    side: 'opposes',
    body:
      'Every nonprofit takes money from somebody, and most take it from the people they serve through dues, tickets or tuition. Being funded by your community is not the same as treating it as a mark.',
    authorPseudonym: 'Demo Founder',
    impact: 7.1,
    ratingCount: 12,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0063',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0062',
    side: 'opposes',
    body:
      'Dues are paid to belong. Each of these four is paid for something the organization would otherwise do anyway, which makes withholding it the business model.',
    authorPseudonym: 'Demo Founder',
    impact: 8.3,
    ratingCount: 11,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0064',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0031',
    side: 'opposes',
    body:
      'That describes advertising, which nobody has proposed. A subscription has the opposite incentive: it is paid by people who want the tool to work.',
    authorPseudonym: 'Demo Founder',
    impact: 5.3,
    ratingCount: 12,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0065',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0064',
    side: 'opposes',
    body:
      'A subscription is paid by the people who already stayed. The incentive is to keep them, and what keeps people is agreeing with them.',
    authorPseudonym: 'Demo Founder',
    impact: 5,
    ratingCount: 0,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0066',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0032',
    side: 'opposes',
    body:
      'Commitments made before an organization had to survive are not sacred. A bylaw written in year one by people who had not yet missed payroll is a hypothesis, not a vow.',
    authorPseudonym: 'Demo Founder',
    impact: 8.1,
    ratingCount: 3,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0067',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0066',
    side: 'opposes',
    body:
      'It was written knowing payroll was coming. A Guardians Council holding a golden share is expensive machinery, and nobody builds that for a hypothesis.',
    authorPseudonym: 'Demo Founder',
    impact: 6.4,
    ratingCount: 14,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0068',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0067',
    side: 'opposes',
    body:
      'Machinery can be expensively wrong. The question the Council exists to answer is whether a proposal trades shared solutions for money, and it should be made to answer it rather than assumed to.',
    authorPseudonym: 'Demo Founder',
    impact: 5,
    ratingCount: 9,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0069',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0035',
    side: 'supports',
    body:
      'Donations and foundation grants are the route the bylaw leaves wide open, and neither has been run anywhere near as hard as this proposal assumes.',
    authorPseudonym: 'Demo Founder',
    impact: 6.4,
    ratingCount: 9,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0070',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0035',
    side: 'supports',
    body:
      'Dues paid to belong, withholding nothing from anyone who does not pay, are not a sale of goods, services, subscriptions or data. Whether the bylaw bars them is an open question worth answering before amending anything.',
    authorPseudonym: 'Demo Founder',
    impact: 6.4,
    ratingCount: 11,
    childSupports: 0,
    childOpposes: 1,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0071',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0070',
    side: 'opposes',
    body:
      'If nothing is withheld, nothing makes a second person pay. Voluntary dues are a donation with a schedule, and the schedule is the only part donations lack.',
    authorPseudonym: 'Demo Founder',
    impact: 4.8,
    ratingCount: 4,
    childSupports: 0,
    childOpposes: 0,
  },
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0072',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0035',
    side: 'supports',
    body:
      'Earned income with no contact with the platform, an endowment or a conference, is bounded in a way all four of these are not.',
    authorPseudonym: 'Demo Founder',
    impact: 6.4,
    ratingCount: 10,
    childSupports: 0,
    childOpposes: 0,
  },
  // A tombstone: a hidden claim keeps its place in the tree and its children,
  // and its body comes back empty. Render the tombstone, not a blank card.
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0101',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0003',
    side: 'opposes',
    body: '',
    authorPseudonym: 'Demo Marten',
    impact: 4.4,
    ratingCount: 3,
    childSupports: 1,
    childOpposes: 0,
    isHidden: true,
  },
  // Its child, so the tombstone is visibly load-bearing rather than a leaf.
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0102',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0101',
    side: 'supports',
    body:
      'A reply under a removed claim stays where it was. The argument above it is gone; this one is not.',
    authorPseudonym: 'Demo Alder',
    impact: 5.6,
    ratingCount: 4,
    childSupports: 0,
    childOpposes: 0,
  },
  // Deliberately points at a claim that is NOT in any payload here: a merge
  // target is not pinned to this community or above the truncation cut, and a
  // client that cannot find it must draw an ordinary node rather than treat
  // the absence as bad data.
  {
    ...base,
    id: 'dddddddd-dddd-4ddd-8ddd-0000000f0103',
    parentId: 'dddddddd-dddd-4ddd-8ddd-0000000f0009',
    side: 'opposes',
    body:
      'Selling services puts the organization in the room as a vendor, which is the objection already made under goods.',
    authorPseudonym: 'Demo Wren',
    impact: 5.9,
    ratingCount: 6,
    childSupports: 0,
    childOpposes: 0,
    mergedInto: 'dddddddd-dddd-4ddd-8ddd-0000000000ee',
  },
]

const edits: Record<string, ClaimEdit[]> = {
  'dddddddd-dddd-4ddd-8ddd-000000000012': [
    {
      id: 'demo-cedit-1',
      oldBody: 'Nearby communities that tried this did not see the predicted harms.',
      byAuthor: true,
      editedAt: daysAgo(6),
    },
  ],
}

const byId = (id: string) => claims.find((c) => c.id === id)

/** parentId is this module's own bookkeeping; the API never puts it in a Claim. */
function strip(demo: DemoClaim): Claim {
  const claim: Claim & { parentId?: string | null } = { ...demo }
  delete claim.parentId
  return claim
}

// Small on purpose: the live route pages at 20, and a demo nobody can page is
// a demo of a feature nobody can see. Three of the root's four supporting
// children arrive first and the fourth — the lowest-rated one, which is
// exactly what silently disappears when a client ignores the cursor — is on
// page two.
const DEMO_PAGE_SIZE = 3

const sortedChildren = (id: string, side: 'supports' | 'opposes'): Claim[] =>
  claims
    .filter((c) => c.parentId === id && c.side === side)
    .sort((a, b) => b.impact - a.impact)
    .map(strip)

/**
 * One page of one side, after `cursor`.
 *
 * The cursor here is the previous page's last id, NOT the server's three-term
 * keyset token — this module stands in for the route's shape, not for its
 * encoding, and a client that reads a cursor as anything but an opaque string
 * it echoes back is already wrong.
 */
function pageOf(
  id: string,
  side: 'supports' | 'opposes',
  cursor: string | null,
): { claims: Claim[]; page: ColumnPage } {
  const all = sortedChildren(id, side)
  const from = cursor ? all.findIndex((c) => c.id === cursor) + 1 : 0
  const slice = all.slice(from, from + DEMO_PAGE_SIZE)
  const hasMore = from + DEMO_PAGE_SIZE < all.length
  const last = slice[slice.length - 1]
  return {
    claims: slice,
    page: { cursor: hasMore && last ? last.id : null, hasMore },
  }
}

function breadcrumbOf(claim: DemoClaim): BreadcrumbItem[] {
  const trail: BreadcrumbItem[] = []
  let parent = claim.parentId ? byId(claim.parentId) : undefined
  while (parent) {
    trail.unshift({ id: parent.id, body: parent.body, side: parent.side })
    parent = parent.parentId ? byId(parent.parentId) : undefined
  }
  return trail
}

function nodeFor(
  claim: DemoClaim,
  cursors: { supports: string | null; opposes: string | null } = { supports: null, opposes: null },
): { data: ClaimNode; meta: ClaimNodeMeta } {
  // Each side is paged independently, exactly as the route does it: a request
  // that names only supportsCursor gets page two of supports and page one of
  // opposes back, and the client is expected to keep only the side it asked to
  // advance.
  const supports = pageOf(claim.id, 'supports', cursors.supports)
  const opposes = pageOf(claim.id, 'opposes', cursors.opposes)
  return {
    data: {
      claim: strip(claim),
      breadcrumb: breadcrumbOf(claim),
      supports: supports.claims,
      opposes: opposes.claims,
    },
    meta: { supports: supports.page, opposes: opposes.page },
  }
}

function depthOf(claim: DemoClaim): number {
  let depth = 0
  let parent = claim.parentId ? byId(claim.parentId) : undefined
  while (parent) {
    depth += 1
    parent = parent.parentId ? byId(parent.parentId) : undefined
  }
  return depth
}

const shape = (): ShapeNode[] =>
  claims.map((c) => ({
    id: c.id,
    parentId: c.parentId,
    side: c.side,
    depth: depthOf(c),
    impact: c.impact,
    isHidden: c.isHidden,
    mergedInto: c.mergedInto,
    // Stands in for: an `excerpt` on each GET /api/communities/:id/claims/shape
    // node — not yet served by the API. The outline map needs a line of text
    // per argument; the live shape route sends ids and structure only.
    excerpt: c.isHidden ? '' : excerptOf(c.body),
  }))

const EXCERPT_MAX = 140
function excerptOf(body: string): string {
  const flat = body.replace(/\s+/g, ' ').trim()
  return flat.length <= EXCERPT_MAX ? flat : `${flat.slice(0, EXCERPT_MAX - 1).trimEnd()}…`
}

const ROOT_PATH = /^\/api\/communities\/[^/]+\/claims\/root$/
const SHAPE_PATH = /^\/api\/communities\/[^/]+\/claims\/shape$/
const EDITS_PATH = /^\/api\/claims\/([^/]+)\/edits$/
const NODE_PATH = /^\/api\/claims\/([^/]+)$/
const WRITE_PATH = /^\/api\/claims\/[^/]+\/(children|rating)$/

/** True for the claim routes this module stands in for, writes included. */
export function isDemoClaimPath(path: string): boolean {
  const p = path.split('?')[0]
  return (
    ROOT_PATH.test(p) ||
    SHAPE_PATH.test(p) ||
    EDITS_PATH.test(p) ||
    NODE_PATH.test(p) ||
    WRITE_PATH.test(p)
  )
}

/** The demo response for a GET path, or undefined when the path is not a claim route. */
export function demoClaimResponse(path: string): unknown {
  const [p, search] = path.split('?')
  const query = new URLSearchParams(search ?? '')
  const cursors = {
    supports: query.get('supportsCursor'),
    opposes: query.get('opposesCursor'),
  }
  let m: RegExpMatchArray | null
  if (ROOT_PATH.test(p)) return nodeFor(claims[0], cursors)
  if (SHAPE_PATH.test(p)) {
    // completeThroughDepth is the deepest level described completely; this demo
    // tree is whole, so nothing is cut.
    const nodes = shape()
    return {
      data: nodes,
      meta: { truncated: false, completeThroughDepth: Math.max(...nodes.map((n) => n.depth)) },
    }
  }
  if ((m = p.match(EDITS_PATH))) return { data: edits[m[1]] ?? [] }
  if ((m = p.match(NODE_PATH))) {
    const claim = byId(m[1])
    return claim ? nodeFor(claim, cursors) : null
  }
  return undefined
}

// --- Demo writes (only with VITE_DEMO_ACCOUNT=connected) --------------------
//
// With the demo Connected account on (src/mocks/demoPosition.ts), adding an
// argument and rating one are answered here, in memory, so the reply flow can
// be shown end to end. Nothing is sent to the API and a reload forgets it all.
// Without the demo account, writes stay off, as above.

const CHILDREN_PATH = /^\/api\/claims\/([^/]+)\/children$/
const RATING_PATH = /^\/api\/claims\/([^/]+)\/rating$/
let demoSeq = 0

/**
 * Answers a demo write, or returns undefined when the path is not one this
 * module writes. Shaped like the live responses: POST children answers
 * `{ data: Claim }`, PUT rating answers `{ data: { impact, ratingCount } }`.
 */
export function demoClaimWrite(
  path: string,
  method: string,
  body: unknown,
): { ok: true; data: unknown } | { ok: false; status: number; error: string } | undefined {
  const p = path.split('?')[0]
  let m: RegExpMatchArray | null
  if (method === 'POST' && (m = p.match(CHILDREN_PATH))) {
    const parent = byId(m[1])
    if (!parent) return { ok: false, status: 404, error: 'Not found' }
    const { side, body: text } = (body ?? {}) as { side?: unknown; body?: unknown }
    if ((side !== 'supports' && side !== 'opposes') || typeof text !== 'string' || !text.trim()) {
      return { ok: false, status: 400, error: 'An argument needs a side and some text.' }
    }
    demoSeq += 1
    const now = new Date().toISOString()
    const claim: DemoClaim = {
      ...base,
      // Still uuid-shaped and all-d, so ?claim= accepts it (see the 🔴 note above).
      id: `dddddddd-dddd-4ddd-8ddd-${String(900000000000 + demoSeq)}`,
      parentId: parent.id,
      side,
      body: text.trim(),
      authorPseudonym: 'Demo reader (you)',
      // Unrated reads exactly 5, the neutral midpoint (see Claim.impact).
      impact: 5,
      ratingCount: 0,
      childSupports: 0,
      childOpposes: 0,
      createdAt: now,
      updatedAt: now,
    }
    claims.push(claim)
    if (side === 'supports') parent.childSupports += 1
    else parent.childOpposes += 1
    return { ok: true, data: { data: strip(claim) } }
  }
  if (method === 'PUT' && (m = p.match(RATING_PATH))) {
    const claim = byId(m[1])
    if (!claim) return { ok: false, status: 404, error: 'Not found' }
    const { rating } = (body ?? {}) as { rating?: unknown }
    if (typeof rating !== 'number') return { ok: false, status: 400, error: 'A rating is a number.' }
    // Only the one in-memory demo reader ever gets here, so their own rating may
    // stick for this visit. Impact is the server's to compute; the demo leaves
    // it where it was rather than invent a formula.
    if (claim.myRating === null) claim.ratingCount += 1
    claim.myRating = rating
    return { ok: true, data: { data: { impact: claim.impact, ratingCount: claim.ratingCount } } }
  }
  return undefined
}
