import type * as THREE from "three";

/** Telemetria local de desempenho (sem envio para lugar nenhum). Lida pelo HUD ?perf=1, pelo window.__game e pelo perf.mjs. */
export class PerfMetrics {
  private frames: number[] = [];
  private readonly max = 900;
  readonly startedAt = performance.now();
  firstFrameMs: number | null = null;
  gpu = "?";

  constructor(private renderer: THREE.WebGLRenderer) {
    try {
      const gl = renderer.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      this.gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    } catch { /* sem info */ }
  }

  frame(frameDtS: number): void {
    if (this.firstFrameMs === null) this.firstFrameMs = performance.now();
    this.frames.push(frameDtS * 1000);
    if (this.frames.length > this.max) this.frames.shift();
  }

  reset(): void { this.frames = []; }

  snapshot() {
    const sorted = [...this.frames].sort((a, b) => a - b);
    const p = (q: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : 0);
    const info = this.renderer.info;
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return {
      samples: sorted.length,
      fpsP50: p(0.5) ? Math.round(1000 / p(0.5)) : 0,
      frameTimeP50Ms: round(p(0.5)),
      frameTimeP95Ms: round(p(0.95)),
      frameTimeP99Ms: round(p(0.99)),
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      jsHeapMb: mem ? round(mem.usedJSHeapSize / 1048576, 1) : null,
      loadTimeMs: this.firstFrameMs === null ? null : Math.round(this.firstFrameMs),
      pixelRatio: this.renderer.getPixelRatio(),
      gpu: this.gpu,
      softwareRenderer: /swiftshader|llvmpipe|software/i.test(this.gpu),
    };
  }
}

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
