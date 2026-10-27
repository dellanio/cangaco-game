export const YAW_STEP = 15;
export const ORBIT_DEGREES_PER_PIXEL = 0.4;
export const DEFAULT_ELEVATION = Math.atan2(70, 42) * 180 / Math.PI;
export const MIN_ELEVATION = 15;
export const MAX_ELEVATION = 88;
/** Presentation only: normalise to (-180, 180], never limit horizontal motion. */
export function clampYaw(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  const value = ((degrees % 360) + 360) % 360;
  return value > 180 ? value - 360 : value;
}
export function clampElevation(degrees: number): number {
  return Number.isFinite(degrees) ? Math.max(MIN_ELEVATION, Math.min(MAX_ELEVATION, degrees)) : DEFAULT_ELEVATION;
}
