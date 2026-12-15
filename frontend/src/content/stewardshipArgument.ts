// The Empowered Stewardship argument, written by Chris Andrews.
//
// This is NOT a stand-in for an API response, and it does not belong in
// src/mocks/. It is the site's own editorial content: one argument about
// Empowered Vote itself, published so a visitor can see what an argument map
// does before they have one of their own. Production communities each hold a
// bare root claim and nothing else, so there is no route this could be
// fetched from, and inventing a community to hold it would put a 62nd entry
// in a directory of Compass topics that this is not one of.
//
// It argues about Empowered Vote and no one else: no real third party is
// named, quoted or characterised, and it references no Compass topic. Every
// claim is the author’s own position or his own statement of the objection
// he is answering.
//
// Ids are editorial handles, not database ids. The chain convention is that
// a reply to x is x-1, a reply to that is x-1-1, and so on.

import type { StewardshipClaim } from '../types'

export const STEWARDSHIP_PROPOSITION_ID = 'root'

// The one-line form of the proposition, for the card in the directory. It
// lives here with the argument rather than in the component so the site has
// one place where this question is worded.
export const STEWARDSHIP_QUESTION =
  'Should Empowered Vote be allowed to sell goods, services, subscriptions or user data to fund itself?'

export const stewardshipClaims: StewardshipClaim[] = [
  { id: 'root', parentId: null, side: null, body: 'Empowered Vote should alter its bylaws so it can sell goods, services, or user data to make a profit and become financially sustainable.' },
  { id: 'gap', parentId: 'root', side: 'opposes', body: 'The proposition names three revenue lines; the bylaw bars four. Subscriptions are missing, and they are the line a platform like this would reach for first.' },
  { id: 'g', parentId: 'root', side: 'supports', body: 'Selling goods is a proven nonprofit revenue line that touches nobody\'s participation: merchandise, printed guides and books fund organizations without anyone\'s data or deliberation being the product.' },
  { id: 'g-s1', parentId: 'g', side: 'supports', body: 'Museum shops, public radio merchandise and university presses fund mission work at scale. The model is ordinary and legible to donors.' },
  { id: 'g-s2', parentId: 'g', side: 'supports', body: 'Of the four revenue lines this one has least contact with the platform. Nothing a member says or does feeds it.' },
  { id: 'g-o1', parentId: 'g', side: 'opposes', body: 'It still changes the relationship. A member who is also a customer has been handed a second role, and the organization now has a reason to care which one they are in.' },
  { id: 'g-o2', parentId: 'g', side: 'opposes', body: 'At this organization\'s scale the margin on merchandise would not cover the staff time to run it.' },
  { id: 'g-o3', parentId: 'g', side: 'opposes', body: 'A storefront is the thin end. Once fulfilment and a payment relationship exist, the next proposal arrives with its infrastructure already built.' },
  { id: 'sv', parentId: 'root', side: 'supports', body: 'Selling services monetizes expertise the organization already has and currently gives away: facilitation, training, and licensing the method to civic groups, districts and newsrooms.' },
  { id: 'sv-s1', parentId: 'sv', side: 'supports', body: 'The expertise is already being given away. Declining to charge for it is a standing subsidy to the institutions most able to pay.' },
  { id: 'sv-s2', parentId: 'sv', side: 'supports', body: 'Institutional buyers can pay where individuals cannot, which is what keeps the platform free for the people it was built for.' },
  { id: 'sv-o1', parentId: 'sv', side: 'opposes', body: 'A client is not a member. Attention follows the party that pays, and that party is often an institution the community is arguing about.' },
  { id: 'sv-o2', parentId: 'sv', side: 'opposes', body: 'Services compete with the product for one small team. Every hour sold is an hour not spent on the platform.' },
  { id: 'sv-o3', parentId: 'sv', side: 'opposes', body: 'The organization would be selling its neutrality as a credential while holding contracts with parties to the disputes it hosts. The conflict does not need anyone to act on it to do its damage.' },
  { id: 'sb', parentId: 'root', side: 'supports', body: 'A paid tier funds the platform directly from the people who value it, with no outside buyer involved and nothing leaving the organization.' },
  { id: 'sb-s1', parentId: 'sb', side: 'supports', body: 'The incentive is the best aligned of the four: the organization is paid to make the tool better for the people actually using it.' },
  { id: 'sb-s2', parentId: 'sb', side: 'supports', body: 'It is the standard model for tools that survive without advertising, and asks nothing of anyone who does not want to pay.' },
  { id: 'sb-o1', parentId: 'sb', side: 'opposes', body: 'It tiers deliberation. A platform for shared solutions where some participants have bought better standing is no longer shared.' },
  { id: 'sb-o2', parentId: 'sb', side: 'opposes', body: 'Whatever sits in the paid tier becomes the thing the organization is paid to keep out of the free tier.' },
  { id: 'sb-o3', parentId: 'sb', side: 'opposes', body: 'The people least able to pay are disproportionately those whose positions are least represented, so the cost lands where the platform most needs voices.' },
  { id: 'd', parentId: 'root', side: 'supports', body: 'Opinion data at this resolution is valuable to campaigns, researchers and media, and selling it is the fastest route to sustainability available.' },
  { id: 'd-s1', parentId: 'd', side: 'supports', body: 'It is by far the most profitable of the four. Nothing else closes the gap on a comparable timescale.' },
  { id: 'd-s2', parentId: 'd', side: 'supports', body: 'Research on how people actually move between positions would be a genuine public good.' },
  { id: 'd-s3', parentId: 'd', side: 'supports', body: 'Consent can be required, granular and revocable, so no individual\'s data moves without their explicit say.' },
  { id: 'd-o1', parentId: 'd', side: 'opposes', body: 'It makes the community the product. Every other line sells something the organization makes; this one sells what its members are.' },
  { id: 'd-o2', parentId: 'd', side: 'opposes', body: 'It changes what people say. Someone who knows their reasoning is for sale reasons differently, so the map degrades at the moment it becomes valuable.' },
  { id: 'd-o3', parentId: 'd', side: 'opposes', body: 'The buyers able to pay most are the parties with most at stake in the outcome. Revenue is highest exactly where the conflict is worst.' },
  { id: 'd-o4', parentId: 'd', side: 'opposes', body: 'Consent from someone who wants to take part is not freely given. The choice offered is participate on these terms or do not participate.' },
  { id: 'd-o5', parentId: 'd', side: 'opposes', body: 'The public-good argument needs no buyer. Aggregate research can be published rather than sold.' },
  { id: 'p1', parentId: 'root', side: 'opposes', body: 'Each of these treats the community as a source of revenue rather than the people the organization exists to serve. Whenever money and service point different ways the organization now has to choose, and before this it did not.' },
  { id: 'p2', parentId: 'root', side: 'opposes', body: 'The platform exists to find shared solutions. A commercial incentive optimizes for what sells, and what sells in civic media is conflict.' },
  { id: 'p3', parentId: 'root', side: 'opposes', body: 'The prohibition is the commitment. A promise the organization can revise when money is short was never a commitment, and the Guardians Council and its golden share exist because this argument was anticipated.' },
  { id: 'p3-s1', parentId: 'p3', side: 'supports', body: 'The question is not whether this proposal is prudent. It is whether this is the kind of organization that keeps a commitment when keeping it is expensive.' },
  { id: 'p4', parentId: 'root', side: 'opposes', body: 'Financial sustainability is real, and this proposal answers it by spending the one asset the organization cannot rebuild: being the party in the room with nothing to sell.' },
  { id: 'p4-o1', parentId: 'p4', side: 'opposes', body: 'This says where the money should not come from. It does not say where it should, and one of donations, grants, dues or unrelated earned income still has to be made to work.' },
  { id: 'g-s1-1', parentId: 'g-s1', side: 'opposes', body: 'Those organizations sell objects about their mission to visitors. This one would be selling to the people whose disagreement is the thing being hosted, which is a different relationship wearing the same clothes.' },
  { id: 'g-s1-1-1', parentId: 'g-s1-1', side: 'opposes', body: 'A tote bag does not create a relationship. Treating a mug as a conflict of interest sets a standard no organization on earth meets.' },
  { id: 'g-s1-1-1-1', parentId: 'g-s1-1-1', side: 'opposes', body: 'The conflict is not in the mug, it is in the line item. Once merchandise is a budget line somebody is accountable for growing it, and the only audience to grow it against is the membership.' },
  { id: 'g-o2-1', parentId: 'g-o2', side: 'opposes', body: 'Margin is not the test. A small, legible revenue line nobody objects to is worth more as proof the organization can earn than it is as money.' },
  { id: 'g-o2-1-1', parentId: 'g-o2-1', side: 'opposes', body: 'Proof bought with staff time the platform needed is not proof. It is a detour with a receipt.' },
  { id: 'g-o3-1', parentId: 'g-o3', side: 'opposes', body: 'A slope is an argument for a handrail, not against the step. Amend the goods clause alone and leave the bars on services, subscriptions and data exactly where they are.' },
  { id: 'g-o3-1-1', parentId: 'g-o3-1', side: 'opposes', body: 'A bylaw amended once for revenue is a bylaw that can be amended again for revenue. What moves is not the clause, it is the demonstration that the clause moves.' },
  { id: 'g-o3-1-1-1', parentId: 'g-o3-1-1', side: 'opposes', body: 'Then nothing can ever be amended, which is not what the Guardians Council was built to do. The golden share exists to judge amendments, not to forbid the category.' },
  { id: 'sv-s2-1', parentId: 'sv-s2', side: 'opposes', body: 'Cross-subsidy holds only while the free side is what the institution is buying access to. The moment it is not, the free side is a cost centre.' },
  { id: 'sv-o1-1', parentId: 'sv-o1', side: 'opposes', body: 'Every funder is already a party with interests. Foundations have programs, preferences and theories of change. A paying client is at least explicit about what it wants.' },
  { id: 'sv-o1-1-1', parentId: 'sv-o1-1', side: 'opposes', body: 'A grant is awarded for work already defined. A contract defines the work. That is a difference in who sets the agenda, and it is not a small one.' },
  { id: 'sv-o3-1', parentId: 'sv-o3', side: 'opposes', body: 'Then take clients only from outside the disputes the platform hosts: train facilitators, license the method to a university. The conflict is a function of who buys, not of selling.' },
  { id: 'sv-o3-1-1', parentId: 'sv-o3-1', side: 'opposes', body: 'Who buys stops being controllable once the revenue is needed. A rule that holds in a good year is tested in a bad one, and the bad year is when the wrong client calls.' },
  { id: 'sv-o3-1-1-1', parentId: 'sv-o3-1-1', side: 'opposes', body: 'That condemns every policy, since every policy is tested when keeping it is inconvenient. The answer is to put the limit somewhere it cannot be waived in the bad year, which is what a bylaw is for.' },
  { id: 'sb-o1-1', parentId: 'sb-o1', side: 'opposes', body: 'Not if the paid tier holds nothing deliberative: no extra weight, no earlier access, no larger voice. A supporter badge and analytics on your own account tier nothing.' },
  { id: 'sb-o1-1-1', parentId: 'sb-o1-1', side: 'opposes', body: 'A tier that includes nothing is a donation wearing a subscription\'s name, and donations are already open. Either it is worth paying for, in which case it is inside the deliberation, or it is not.' },
  { id: 'sb-o1-1-1-1', parentId: 'sb-o1-1-1', side: 'opposes', body: 'Donations and dues are not the same instrument. Recurring revenue is the difference between a budget and a hope, and whether the bylaw bars dues is a question nobody has actually answered.' },
  { id: 'sb-o3-1', parentId: 'sb-o3', side: 'opposes', body: 'Fee waivers are standard, cheap to administer, and every subscription business runs them.' },
  { id: 'sb-o3-1-1', parentId: 'sb-o3-1', side: 'opposes', body: 'A waiver is a means test. Asking somebody to declare hardship before they may take part is a worse ask than the fee was.' },
  { id: 'd-o1-1', parentId: 'd-o1', side: 'opposes', body: 'Aggregate data about positions is not the people holding them. De-identification is a real technique, not a fig leaf.' },
  { id: 'd-o1-1-1', parentId: 'd-o1-1', side: 'opposes', body: 'At this resolution, a named community with a small membership and a position on one specific proposal, de-identification is a claim that gets weaker every year, and the organization would be making it about its own members.' },
  { id: 'd-o2-1', parentId: 'd-o2', side: 'opposes', body: 'Only if members know, and disclosure would be required anyway. Platforms whose data is openly for sale still get plenty out of their users.' },
  { id: 'd-o2-1-1', parentId: 'd-o2-1', side: 'opposes', body: 'They get volume, not candour. This platform\'s entire output is the quality of what somebody is willing to say at the moment they suspect they are wrong.' },
  { id: 'd-o3-1', parentId: 'd-o3', side: 'opposes', body: 'Sell only to accredited researchers under a use licence. The commercial buyers are the problem; the researchers are not.' },
  { id: 'd-o3-1-1', parentId: 'd-o3-1', side: 'opposes', body: 'Research licensing does not close the gap, and closing the gap fast was the whole case for this branch. Keep the researchers and the revenue argument disappears; keep the revenue and researchers are not who is paying.' },
  { id: 'd-o3-1-1-1', parentId: 'd-o3-1-1', side: 'opposes', body: 'Then say it plainly: this branch survives only as a commercial sale. That is worth stating, because it is the version the bylaw bars and the version the decision is actually about.' },
  { id: 'p1-1', parentId: 'p1', side: 'opposes', body: 'Every nonprofit takes money from somebody, and most take it from the people they serve through dues, tickets or tuition. Being funded by your community is not the same as treating it as a mark.' },
  { id: 'p1-1-1', parentId: 'p1-1', side: 'opposes', body: 'Dues are paid to belong. Each of these four is paid for something the organization would otherwise do anyway, which makes withholding it the business model.' },
  { id: 'p2-1', parentId: 'p2', side: 'opposes', body: 'That describes advertising, which nobody has proposed. A subscription has the opposite incentive: it is paid by people who want the tool to work.' },
  { id: 'p2-1-1', parentId: 'p2-1', side: 'opposes', body: 'A subscription is paid by the people who already stayed. The incentive is to keep them, and what keeps people is agreeing with them.' },
  { id: 'p3-1', parentId: 'p3', side: 'opposes', body: 'Commitments made before an organization had to survive are not sacred. A bylaw written in year one by people who had not yet missed payroll is a hypothesis, not a vow.' },
  { id: 'p3-1-1', parentId: 'p3-1', side: 'opposes', body: 'It was written knowing payroll was coming. A Guardians Council holding a golden share is expensive machinery, and nobody builds that for a hypothesis.' },
  { id: 'p3-1-1-1', parentId: 'p3-1-1', side: 'opposes', body: 'Machinery can be expensively wrong. The question the Council exists to answer is whether a proposal trades shared solutions for money, and it should be made to answer it rather than assumed to.' },
  { id: 'p4-o1-s1', parentId: 'p4-o1', side: 'supports', body: 'Donations and foundation grants are the route the bylaw leaves wide open, and neither has been run anywhere near as hard as this proposal assumes.' },
  { id: 'p4-o1-s2', parentId: 'p4-o1', side: 'supports', body: 'Dues paid to belong, withholding nothing from anyone who does not pay, are not a sale of goods, services, subscriptions or data. Whether the bylaw bars them is an open question worth answering before amending anything.' },
  { id: 'p4-o1-s2-1', parentId: 'p4-o1-s2', side: 'opposes', body: 'If nothing is withheld, nothing makes a second person pay. Voluntary dues are a donation with a schedule, and the schedule is the only part donations lack.' },
  { id: 'p4-o1-s3', parentId: 'p4-o1', side: 'supports', body: 'Earned income with no contact with the platform, an endowment or a conference, is bounded in a way all four of these are not.' },
]
