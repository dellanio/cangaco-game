import { SIM_DT } from "../sim/world";

/** Loop com passo fixo para a simulação (determinística) e render a cada frame. */
export class Loop {
  timeScale = 1;
  private acc = 0;
  private last = 0;
  private raf = 0;
  constructor(private stepSim: (dt: number) => void, private render: (frameDt: number) => void) {}
  start(): void {
    this.last = performance.now();
    const frame = (now: number) => {
      const frameDt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.acc += frameDt * this.timeScale;
      let steps = 0;
      while (this.acc >= SIM_DT && steps < 8 * Math.max(1, this.timeScale)) { this.stepSim(SIM_DT); this.acc -= SIM_DT; steps++; }
      if (steps >= 8 * Math.max(1, this.timeScale)) this.acc = 0; // evita espiral da morte
      this.render(frameDt);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop(): void { cancelAnimationFrame(this.raf); }
  /** Para o loop depois de desenhar mais um frame (prints do Visual QA em máquina sem GPU, onde cada frame é lento). */
  freeze(): Promise<void> {
    return new Promise((res) => { cancelAnimationFrame(this.raf); requestAnimationFrame((now) => { this.last = now; this.render(0); res(); }); });
  }
  resume(): void { this.stop(); this.start(); }
}
