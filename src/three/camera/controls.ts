import './controls.css';

import { YAW_LIMIT, YAW_STEP, clampYaw } from './yaw';

/** Local presentation controls: native buttons, no window keyboard shortcuts. */
export function mountCameraControls(onChange: (yaw: number) => void) {
  let yaw = 0;
  const root = document.createElement('div');
  root.className = 'three-camera-controls';
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Orientação da câmera');
  const button = (label: string, symbol: string, action: () => void) => {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = symbol;
    node.title = label;
    node.setAttribute('aria-label', label);
    node.addEventListener('click', action);
    root.append(node);
    return node;
  };
  const left = button('Girar esquerda', '↶', () => setYaw(yaw - YAW_STEP));
  button('Voltar à câmera original', '↺', () => setYaw(0));
  const right = button('Girar direita', '↷', () => setYaw(yaw + YAW_STEP));
  const angle = document.createElement('output');
  angle.setAttribute('aria-live', 'polite');
  angle.setAttribute('aria-label', 'Ângulo da câmera');
  root.append(angle);
  // Prevent the existing global Space/navigation listeners from consuming native
  // button activation. No preventDefault: Tab, Enter and Space remain native.
  for (const name of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'wheel']) {
    root.addEventListener(name, event => event.stopPropagation());
  }
  function update() {
    left.disabled = yaw === -YAW_LIMIT;
    right.disabled = yaw === YAW_LIMIT;
    angle.value = `${yaw > 0 ? '+' : ''}${yaw}°`;
    root.dataset.yaw = String(yaw);
  }
  function setYaw(value: number) {
    const next = clampYaw(value);
    if (next === yaw) return;
    yaw = next;
    update();
    onChange(yaw);
  }
  update();
  document.body.append(root);
  return {
    setYaw,
    position(rect: DOMRect) {
      root.style.top = `${rect.top}px`;
      root.style.right = `${Math.max(0, window.innerWidth - rect.right)}px`;
      root.hidden = rect.width === 0 || rect.height === 0;
    },
    dispose() { root.remove(); },
  };
}
