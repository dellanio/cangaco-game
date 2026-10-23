export const YAW_LIMIT = 30;
export const YAW_STEP = 5;
/** Presentation domain invariant; applies even without the buttons. */
export function clampYaw(degrees: number): number {
  return Number.isFinite(degrees) ? Math.max(-YAW_LIMIT, Math.min(YAW_LIMIT, degrees)) : 0;
}
