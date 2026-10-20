// URLs dos GLB próprios (Blender, D-030). Seguro em Node (pnpm sim): sem import.meta.env fora do Vite.
const BASE = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";
export const CABRA_URL = `${BASE}models/cabra.glb`;
export const MOUND_URL = `${BASE}models/cupinzeiro.glb`;
export const CACTUS_URL = `${BASE}models/mandacaru.glb`;
export const MODEL_URLS = [CABRA_URL, MOUND_URL, CACTUS_URL];
