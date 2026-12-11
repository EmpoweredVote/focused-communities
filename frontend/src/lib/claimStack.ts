/** How far each step down the claim stack is indented, capped so a deep argument stays readable. */
export const STACK_STEP_REM = 1.25
export const STACK_MAX_STEPS = 5
export const stackIndent = (step: number) => `${Math.min(step, STACK_MAX_STEPS) * STACK_STEP_REM}rem`
