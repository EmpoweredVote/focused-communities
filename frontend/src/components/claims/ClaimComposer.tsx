import { useState } from 'react'
import { CharCounter } from '../CharCounter'
import { useCreateClaim } from '../../hooks/useClaimMutations'
import { useDraft } from '../../hooks/useDraft'
import { useClaimNode, useViewer } from '../../hooks/useClaims'
import type { ClaimSide } from '../../types'

interface ClaimComposerProps {
  /** The claim the new one is attached to. */
  parentId: string
  side: ClaimSide
  /** Called after the claim is created, and when the reader backs out. */
  onClose: () => void
  /**
   * Move this composer to another claim, same side. Called only when the
   * reader takes up the offer made after a merged parent; the draft has
   * already been written under the destination's key by then, so the caller's
   * job is to put the destination on screen with a composer open on it.
   */
  onMoveTo: (parentId: string) => void
  /**
   * This composer is open because the reader took the offer after a merged
   * parent, rather than because they opened it. Arriving is otherwise silent:
   * the refusal that explained the move belongs to the composer they left, so
   * what reappears here is an ordinary form holding text, and a reader who
   * clicked quickly never registers that the parent changed.
   */
  movedByMerge?: boolean
}

// The server's bounds, measured the same way the server measures them — on the
// TRIMMED body (routes/claimWrites.ts, BODY_MIN/BODY_MAX). A client that
// counted the untrimmed string would let through ten spaces and get a 400 the
// reader cannot act on.
const BODY_MIN = 10
const BODY_MAX = 500
// The field's own label, distinct from the trigger that opened the form so
// that two controls on screen do not share one name.
const FIELD_LABEL: Record<ClaimSide, string> = {
  supports: 'Your supporting argument',
  opposes: 'Your opposing argument',
}

/**
 * The draft key carries the SIDE as well as the parent (R99), and the VIEWER.
 *
 * Keyed by parent alone, a reader who starts a supporting argument, changes
 * their mind and opens the opposing composer on the same claim finds their own
 * supporting text waiting there as the opposing one. The two are different
 * drafts about the same claim and must not share a slot.
 *
 * The viewer is the third term, and the one that was missing: `signOut()`
 * forgets the token and leaves localStorage's drafts where they are, so on a
 * shared device the next reader opening the same composer found the previous
 * reader's half-written argument in it. Same reasoning as the query keys —
 * anything that can hold one reader's words carries who they were.
 */
function claimDraftKey(parentId: string, side: ClaimSide, viewer: string): string {
  return `draft-claim-${viewer}-${side}-${parentId}`
}

/**
 * How much of the destination claim goes on the button.
 *
 * A claim is up to BODY_MAX characters and a button is not, but the reader is
 * being asked to decide where their argument goes, so the destination has to
 * be nameable rather than merely referred to. Long enough to recognise the
 * point being made, short enough to stay a button.
 */
const OFFER_PREVIEW_MAX = 90

function preview(body: string): string {
  if (body.length <= OFFER_PREVIEW_MAX) return body
  // Cut at a word boundary where there is one in reach, so the preview ends on
  // a word rather than mid-syllable.
  const cut = body.slice(0, OFFER_PREVIEW_MAX)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > OFFER_PREVIEW_MAX - 20 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

/**
 * What the reader is told when the server refuses.
 *
 * Keyed on the server's error CODE where there is one, and on the status
 * otherwise. The code is what lets this say which of two refusals that share a
 * status actually happened — ANCESTOR_NOT_VISIBLE and CLAIM_NOT_FOUND are both
 * 404, and the write route takes deliberate care to keep them apart, because
 * only one of them suggests making the argument somewhere else.
 *
 * The status branches below are still the whole answer for anything that did
 * not come back in the claims API's envelope: a proxy's error page, or any
 * endpoint that answers in the older flat shape. Each of those lines says only
 * what the status alone supports.
 */
function createFailureMessage(err: { status?: number; reason?: string; code?: string }): string {
  if (err.status === 403 && err.reason === 'suspended') {
    return 'Your account is suspended, so this argument was not added.'
  }
  if (err.status === 403 && err.reason === 'tier') {
    return 'Adding an argument is open to connected accounts, so this one was not added.'
  }
  if (err.status === 403) {
    return 'The server refused this argument, so it was not added.'
  }
  if (err.code === 'ANCESTOR_NOT_VISIBLE') {
    // Not the point being answered — the discussion above it. Worth saying,
    // because the argument may still have a place elsewhere in the tree.
    return 'The discussion above this point was removed, so this was not added. The argument may still belong elsewhere in this tree.'
  }
  if (err.code === 'CLAIM_NOT_FOUND') {
    return 'The claim you are answering is no longer part of this argument, so this was not added.'
  }
  if (err.code === 'CLAIM_MERGED') {
    return 'That claim has been merged into another one, so nothing can be added under it.'
  }
  if (err.code === 'MAX_DEPTH_REACHED') {
    return 'This argument has reached its maximum depth, so nothing further can be added here.'
  }
  if (err.code === 'INVALID_BODY') {
    // The server measures the trimmed body against the same two bounds this
    // form counts against, so the numbers here are the server's own.
    return `An argument has to be between ${BODY_MIN} and ${BODY_MAX} characters, so this one was not added.`
  }
  if (err.status === 404) {
    // No code came through: the two 404s above cannot be told apart, and
    // guessing which one happened would be inventing the reason.
    return 'The claim you are answering is no longer part of this argument, so this was not added.'
  }
  if (err.status === 409) {
    return 'That claim has been merged into another one, so nothing can be added under it.'
  }
  if (err.status === 422) {
    return 'This argument has reached its maximum depth, so nothing further can be added here.'
  }
  if (err.status === 400) {
    return 'The server would not accept this text, so it was not added.'
  }
  if (err.status === 429) {
    return 'That was a lot of writing at once, so this one was not added. Try again shortly.'
  }
  if (err.status === 0) {
    return 'That argument could not be sent, so it was not added.'
  }
  return `That argument was not added (error ${err.status ?? 'unknown'}).`
}

/**
 * Writes one child claim under `parentId`.
 *
 * It does NOT gate itself: the caller mounts it only for a reader
 * `canRateClaims()` admits, because the surface above knows the reason for a
 * refusal and owns the wording of the invitation. The server is the real gate
 * and its refusal is surfaced here rather than swallowed.
 */
export function ClaimComposer({
  parentId,
  side,
  onClose,
  onMoveTo,
  movedByMerge,
}: ClaimComposerProps) {
  const { viewer } = useViewer()
  const [body, setBody, clearDraft] = useDraft(claimDraftKey(parentId, side, viewer))
  const [touched, setTouched] = useState(false)
  const create = useCreateClaim()

  // The claim this argument's parent was merged into, if that is why the write
  // was refused. Reading it is what makes the offer nameable — and it is the
  // same request the tree will make when the reader takes the offer up, so it
  // is already cached by the time they land there.
  const mergedInto = (create.error as { mergedInto?: string } | null)?.mergedInto
  const destination = useClaimNode(mergedInto)
  const destinationClaim = destination.data?.node.claim
  /**
   * The offer is made only when it can be honoured.
   *
   * A hidden claim is served as a tombstone — 200, body withheld — so there is
   * nothing to put on a button and nothing to promise about where the reader
   * is going.
   *
   * A destination that has ITSELF been merged is the worse case, and the
   * reason this is a list rather than a null check. Merge chains exist; the
   * API bounds them with MERGE_CHAIN_TOO_LONG rather than forbidding them. The
   * tree gates the composer behind noWritesReason(), so sending a reader to a
   * merged claim lands them somewhere that renders no composer at all — and
   * the draft, already written under that claim's key, would have no box to
   * appear in. The paragraph this whole path exists to protect would be gone
   * from the screen while the interface said it had been kept. Walking the
   * chain to its end is the richer answer and is not this change; declining to
   * offer leaves the reader exactly where they were, which is honest.
   */
  const offer =
    mergedInto &&
    destinationClaim &&
    !destinationClaim.isHidden &&
    !destinationClaim.mergedInto &&
    destinationClaim.body
      ? destinationClaim
      : null

  /**
   * Take the words to the other claim.
   *
   * The draft is keyed by parent, so moving the composer without moving the
   * draft would show the reader an empty box and quietly strand the paragraph
   * they were promised was kept. Written under the destination's key first,
   * then cleared from this one, so no instant exists where it is in neither.
   */
  function acceptOffer(destinationId: string) {
    if (body) localStorage.setItem(claimDraftKey(destinationId, side, viewer), body)
    clearDraft()
    onMoveTo(destinationId)
  }

  const trimmed = body.trim()
  const tooShort = trimmed.length < BODY_MIN
  const tooLong = trimmed.length > BODY_MAX
  const error = touched && tooShort ? `An argument must be at least ${BODY_MIN} characters.` : ''
  const canSubmit = !tooShort && !tooLong && !create.isPending
  // The minimum, said up front and counted down while typing, so the grey
  // button never leaves the reader guessing why it will not add.
  const left = BODY_MIN - trimmed.length
  const hint =
    trimmed.length === 0
      ? `Write at least ${BODY_MIN} characters.`
      : left > 0
        ? `${left} more ${left === 1 ? 'character' : 'characters'} to go.`
        : 'You can add it now.'

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!canSubmit) return
    create.mutate(
      { parentId, side, body: trimmed },
      {
        onSuccess: () => {
          // The only path that discards the reader's text. Every failure keeps
          // it: it is the one thing in this feature they cannot get back.
          clearDraft()
          onClose()
        },
      },
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      data-claim-composer={side}
      className="mt-3 rounded-lg border border-border-light bg-surface-card p-3"
    >
      {movedByMerge && (
        // role="status" rather than a visual note alone: the move happened on
        // a click that also changed what is on screen, which is exactly the
        // kind of change a reader not watching the breadcrumb misses.
        <p
          role="status"
          data-testid="claim-composer-moved"
          className="mb-2 text-xs text-text-secondary"
        >
          The claim you were answering was merged into this one, so your text came here with you.
        </p>
      )}
      <label
        htmlFor={`claim-composer-${side}`}
        className="block text-sm font-medium text-text-secondary"
      >
        {FIELD_LABEL[side]}
      </label>
      <p id={`claim-composer-${side}-hint`} className="mt-1 text-xs text-text-muted">
        {hint}
      </p>
      <textarea
        id={`claim-composer-${side}`}
        aria-describedby={`claim-composer-${side}-hint`}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onBlur={() => setTouched(true)}
        maxLength={BODY_MAX}
        rows={3}
        className="mt-2.5 w-full resize-none rounded-lg border border-border-medium px-3 py-2 text-sm focus:outline-2 focus:outline-offset-2 focus:outline-focus-ring"
      />
      <CharCounter value={body} max={BODY_MAX} />
      {error && <p className="mt-1 text-xs text-text-body">{error}</p>}

      {create.isError && create.error && (
        <div role="alert" data-testid="claim-composer-error" className="mt-1 text-xs text-text-body">
          <p>{createFailureMessage(create.error)}</p>
          {/* Said once, every time, so the reader can see their words are not
              gone before they decide what to do next. */}
          <p className="text-text-secondary">Your text has been kept.</p>
          {offer && (
            <button
              type="button"
              data-testid="claim-composer-merge-offer"
              onClick={() => acceptOffer(offer.id)}
              className="mt-2 block w-full rounded-lg border border-border-medium px-3 py-2 text-left text-xs text-text-body transition-colors hover:bg-surface-hover"
            >
              <span className="block font-medium">Add it under this claim instead</span>
              <span className="mt-0.5 block text-text-secondary">{preview(offer.body)}</span>
            </button>
          )}
        </div>
      )}

      <div className="mt-2 flex items-center gap-2">
        <button
          type="submit"
          disabled={!canSubmit}
          // Brand teal with white text, as the page's other teal buttons (6.66:1;
          // black on this teal would be 3.12:1). Dark mode takes the light teal
          // with black text (8.48:1). No colour change on hover. Until the
          // argument is long enough it is grey rather than faded teal: white on
          // a half-opacity teal was 2.33:1; secondary text on the hover surface
          // is 6.61:1 light, 9.96:1 dark.
          className="rounded-lg bg-ev-teal px-4 py-2 text-sm font-semibold text-white dark:bg-ev-teal-light dark:text-black disabled:cursor-not-allowed disabled:bg-surface-hover disabled:text-text-secondary dark:disabled:bg-surface-hover dark:disabled:text-text-secondary"
        >
          {create.isPending ? 'Adding...' : 'Add argument'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-surface-hover"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
