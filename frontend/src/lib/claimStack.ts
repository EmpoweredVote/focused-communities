/**
 * How far each step down the claim stack is indented.
 *
 * The indent does one job: a box that answers the box above it must sit
 * further right. The elbow joint drawn between them (`border-b border-l`, in
 * ClaimStack and on ArgumentTree's focused claim) only reads as "answers"
 * because the box it joins is further out; at an equal left edge the same
 * mark reads as a sibling connector, which is worse than no mark at all.
 *
 * The server allows 50 levels — `MAX_CLAIM_DEPTH` in ev-accounts, where a root
 * is depth 0 — and 50 full steps fit on no screen. So the step decays rather
 * than stopping: full steps while there is room, then fine ones. That keeps
 * the order visible to depth 12 inside 8rem.
 *
 * Past that it does plateau, because no bounded indent can order 50 boxes.
 * `stackIndentFlat` names that case so a caller can state the step in text
 * instead of letting the geometry imply something false. Nothing here hardcodes
 * 50: the cap lives in three places in ev-accounts (a route, a breadcrumb query
 * and a CHECK constraint) and may move, so this degrades at any depth.
 */
export const STACK_STEP_REM = 1.25
/** Steps that get a full-width indent. */
export const STACK_FULL_STEPS = 5
/** The smallest step that still reads as a step rather than a wobble: 4px. */
export const STACK_FINE_STEP_REM = 0.25
/** Hard ceiling, so a deep trail cannot squeeze the card off a narrow screen. */
export const STACK_MAX_INDENT_REM = 8

export function stackIndentRem(step: number): number {
  const n = Math.max(0, step)
  if (n <= STACK_FULL_STEPS) return n * STACK_STEP_REM
  const grown =
    STACK_FULL_STEPS * STACK_STEP_REM + (n - STACK_FULL_STEPS) * STACK_FINE_STEP_REM
  return Math.min(grown, STACK_MAX_INDENT_REM)
}

export const stackIndent = (step: number) => `${stackIndentRem(step)}rem`

/**
 * True when indent alone can no longer show that `step` sits under `step - 1`,
 * so the caller must say which step it is in words. Step 0 is never flat: it
 * has nothing above it.
 */
export const stackIndentFlat = (step: number) =>
  step > 0 && stackIndentRem(step) === stackIndentRem(step - 1)
