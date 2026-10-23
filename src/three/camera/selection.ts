import { Vector3 } from 'three';
import type { OrthographicCamera } from 'three';

export interface Point { x: number; y: number }
/** Original input points remain world pixels. Only the Three query projects them. */
export function screenPoint(camera: OrthographicCamera, point: Point, width: number, height: number): Point {
  const p = new Vector3(point.x / 64, 0, point.y / 64).project(camera);
  return { x: (p.x + 1) * width / 2, y: (1 - p.y) * height / 2 };
}
export function screenBox(camera: OrthographicCamera, a: Point, b: Point, width: number, height: number) {
  const p = screenPoint(camera, a, width, height), q = screenPoint(camera, b, width, height);
  return { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), width: Math.abs(p.x - q.x), height: Math.abs(p.y - q.y) };
}
export function mountSelectionBox(parent: HTMLElement) {
  const node = document.createElement('div');
  node.className = 'three-camera-selection';
  node.hidden = true;
  parent.append(node);
  return {
    draw(camera: OrthographicCamera, box: { a: Point; b: Point } | null, width: number, height: number) {
      node.hidden = box === null;
      if (!box) return;
      const r = screenBox(camera, box.a, box.b, width, height);
      node.style.left = `${r.x}px`;
      node.style.top = `${r.y}px`;
      node.style.width = `${r.width}px`;
      node.style.height = `${r.height}px`;
    },
    dispose() { node.remove(); },
  };
}
