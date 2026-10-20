// Áudio procedural com jsfxr (MIT, sem assets nem SaaS) + WebAudio. Desbloqueia no primeiro gesto do jogador.
import { sfxr } from "jsfxr";

type Preset = "pickupCoin" | "laserShoot" | "explosion" | "powerUp" | "hitHurt" | "jump" | "blipSelect" | "click";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  muted = new URLSearchParams(location.search).has("mute");
  volume = 0.5;

  /** Registra sons nomeados a partir de presets do sfxr (com seed fixa para o som ser estável entre builds). */
  constructor(private presets: Record<string, Preset>) {
    const unlock = () => this.unlock();
    addEventListener("pointerdown", unlock, { once: true });
    addEventListener("keydown", unlock, { once: true });
  }

  unlock(): void {
    if (this.ctx) return;
    try {
      this.ctx = new AudioContext();
      const ctx = this.ctx;
      const realRandom = Math.random;
      for (const [name, preset] of Object.entries(this.presets)) {
        // jsfxr sorteia com Math.random: trocamos por um RNG com seed para o som ser o mesmo em todo build.
        Math.random = seeded(hash(name));
        try {
          const synth = sfxr.generate(preset);
          const src = sfxr.toWebAudio(synth, ctx);
          if (src?.buffer) this.buffers.set(name, src.buffer);
        } finally {
          Math.random = realRandom;
        }
      }
    } catch (e) {
      console.warn("áudio indisponível", e);
    }
  }

  play(name: string, opts: { pitchVar?: number; gain?: number } = {}): void {
    if (this.muted || !this.ctx) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * (opts.pitchVar ?? 0.08);
    const g = this.ctx.createGain();
    g.gain.value = this.volume * (opts.gain ?? 1);
    src.connect(g).connect(this.ctx.destination);
    src.start();
  }

  toggleMute(): boolean { this.muted = !this.muted; return this.muted; }
}

function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

function hash(s: string): number { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
