import './controls.css';

import { YAW_STEP, clampYaw, clampElevation, DEFAULT_ELEVATION } from './yaw';

/** Local presentation controls: native buttons, no window keyboard shortcuts. */
export function mountCameraControls(onChange: (yaw: number, elevation: number) => void) {
  let yaw = 0, elevation = DEFAULT_ELEVATION;
  const root = document.createElement('div');
  root.className = 'three-camera-controls';
  root.title = 'Botão do meio + arrastar: girar a câmera';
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
  button('Girar esquerda', '↶', () => setYaw(yaw - YAW_STEP));
  button('Voltar à câmera original', '↺', reset);
  button('Girar direita', '↷', () => setYaw(yaw + YAW_STEP));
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
    angle.value = `${yaw > 0 ? '+' : ''}${Math.round(yaw)}° · ${Math.round(elevation)}°`;
    root.dataset.yaw = String(yaw);
    root.dataset.elevation = String(elevation);
  }
  function setOrientation(value: number, pitch: number) {
    const next = clampYaw(value), nextElevation = clampElevation(pitch);
    if (next === yaw && nextElevation === elevation) return;
    yaw = next; elevation = nextElevation;
    update();
    onChange(yaw, elevation);
  }
  function setYaw(value: number) { setOrientation(value, elevation); }
  function reset() { setOrientation(0, DEFAULT_ELEVATION); }
  update();
  document.body.append(root);
  return {
    setYaw, setOrientation, reset,
    position(rect: DOMRect) {
      root.style.top = `${rect.top}px`;
      root.style.right = `${Math.max(0, window.innerWidth - rect.right)}px`;
      root.hidden = rect.width === 0 || rect.height === 0;
    },
    dispose() { root.remove(); },
  };
}
