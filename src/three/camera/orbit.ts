import { ORBIT_DEGREES_PER_PIXEL } from './yaw';

/** Canvas-local pointer ownership; no simulation or original input dependency. */
export function mountOrbit(canvas: HTMLCanvasElement, options: {
  signal: AbortSignal;
  start: () => void;
  move: (yawDelta: number, elevationDelta: number) => void;
  end: () => void;
}) {
  let pointer: { id: number; x: number; y: number } | null = null;
  const events = { signal: options.signal };
  function cancel() {
    const id = pointer?.id;
    if (id === undefined) return;
    pointer = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    options.end();
  }
  function suppressMiddle(event: MouseEvent) { if (event.button === 1) event.preventDefault(); }
  canvas.addEventListener('mousedown', suppressMiddle, events);
  canvas.addEventListener('auxclick', suppressMiddle, events);
  canvas.addEventListener('pointerdown', event => {
    if (pointer) { event.preventDefault(); return; }
    if (event.button !== 1) return;
    event.preventDefault();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    options.start();
  }, events);
  canvas.addEventListener('pointermove', event => {
    if (!pointer || pointer.id !== event.pointerId) return;
    event.preventDefault();
    if (!(event.buttons & 4)) { cancel(); return; }
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    pointer.x = event.clientX; pointer.y = event.clientY;
    // Dragging down tilts the view down with the hand (operator report: the old -dy felt inverted).
    options.move(dx * ORBIT_DEGREES_PER_PIXEL, dy * ORBIT_DEGREES_PER_PIXEL);
  }, events);
  canvas.addEventListener('pointerup', event => {
    if (pointer?.id === event.pointerId && event.button === 1) { event.preventDefault(); cancel(); }
  }, events);
  for (const name of ['pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(name, event => { if (pointer?.id === event.pointerId) cancel(); }, events);
  }
  window.addEventListener('blur', cancel, events);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); }, events);
  options.signal.addEventListener('abort', cancel, { once: true });
  return { get active() { return pointer !== null; }, cancel };
}
