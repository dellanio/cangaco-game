// Feedback visual do PIANCÓ (ART-BIBLE B12 / game-feel.md): poeira de passo e marcador de destino/alvo.
// O flash local de acerto vive na view do combatente (views.ts). Tudo é só apresentação: RNG visual próprio (nunca world.rng),
// números em tuning.presentation, reduced-motion desliga poeira e flash.
import * as THREE from "three";
import { roleHex } from "../../render/materials";
import tuning from "../../../tuning/game.json";

const P = tuning.presentation;

/** mulberry32 com semente fixa de arte: o mesmo passo gera a mesma poeira em qualquer execução, sem tocar no RNG da sim. */
function visualRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

interface Puff { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; t: number; life: number; vx: number; vz: number; r: number }
interface Marker { mesh: THREE.Mesh; t: number }

export interface FxStats { dustActive: number; dustSpawned: number; dustDropped: number; flashesStarted: number; flashesSuppressed: number; markersActive: number; markersSpawned: number }

export class PiancoFx {
  private rnd = visualRng(0x5eed);
  private puffs: Puff[] = [];
  private markers: Marker[] = [];
  private geo = new THREE.CircleGeometry(1, 10);
  private markerGeo = new THREE.RingGeometry(0.34, 0.44, 28);
  private markerMat = new THREE.MeshBasicMaterial({ color: roleHex("paper"), transparent: true, opacity: 0.95, depthWrite: false });
  private markerMatEarth = new THREE.MeshBasicMaterial({ color: roleHex("earthShadow"), transparent: true, opacity: 0.9, depthWrite: false });
  readonly stats: FxStats = { dustActive: 0, dustSpawned: 0, dustDropped: 0, flashesStarted: 0, flashesSuppressed: 0, markersActive: 0, markersSpawned: 0 };
  /** Instantes (s de apresentação) dos efeitos mais recentes, para a prova temporal. */
  readonly lastAt = { dust: -1, flash: -1, marker: -1 };

  constructor(private scene: THREE.Scene, private reduced: boolean) {
    for (let i = 0; i < P.dustGlobalCap; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: roleHex("sand"), transparent: true, opacity: 0, depthWrite: false });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.rotation.x = -Math.PI / 2; mesh.visible = false; mesh.renderOrder = -1;
      scene.add(mesh);
      this.puffs.push({ mesh, mat, t: 1e9, life: P.dustLifetimeMs / 1000, vx: 0, vz: 0, r: 0 });
    }
  }

  /** Uma passada: `dustPerStep` partículas saindo do pé, vida `dustLifetimeMs`, deriva ≤ `dustRadiusTiles`. */
  /** Diagnóstico (?vfx=0): desliga poeira, marcadores e flash para o vídeo "sem VFX"; nunca afeta a sim. */
  enabled = true;

  dust(x: number, z: number, now: number): void {
    if (this.reduced || !this.enabled) return;
    this.lastAt.dust = now;
    for (let n = 0; n < P.dustPerStep; n++) {
      const p = this.puffs.find((q) => q.t >= q.life); // pool: com o cap global cheio, a partícula é descartada
      if (!p) { this.stats.dustDropped++; continue; }
      const a = this.rnd() * Math.PI * 2, d = 0.4 + this.rnd() * 0.6;
      p.t = 0; p.life = P.dustLifetimeMs / 1000;
      p.vx = (Math.cos(a) * d * P.dustRadiusTiles) / p.life; p.vz = (Math.sin(a) * d * P.dustRadiusTiles) / p.life;
      p.r = 0.05 + this.rnd() * 0.03;
      p.mesh.position.set(x + (this.rnd() - 0.5) * 0.06, 0.04, z + (this.rnd() - 0.5) * 0.06);
      p.mesh.scale.setScalar(p.r);
      p.mat.opacity = P.dustStartOpacity;
      p.mesh.visible = true;
      this.stats.dustSpawned++;
    }
  }

  /** Marcador terra/papel de 1 s no destino (papel) ou no alvo de ataque (terra). */
  marker(x: number, z: number, now: number, attack = false): void {
    if (!this.enabled) return;
    const mesh = new THREE.Mesh(this.markerGeo, attack ? this.markerMatEarth : this.markerMat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, 0.03, z); mesh.renderOrder = -1;
    this.scene.add(mesh);
    this.markers.push({ mesh, t: 0 });
    this.lastAt.marker = now;
    this.stats.markersSpawned++;
  }

  update(dt: number): void {
    let alive = 0;
    for (const p of this.puffs) {
      if (p.t >= p.life) continue;
      p.t += dt;
      if (p.t >= p.life) { p.mesh.visible = false; continue; }
      const k = p.t / p.life;
      p.mesh.position.x += p.vx * dt; p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(p.r * (1 + 0.8 * k));
      p.mat.opacity = P.dustStartOpacity * (1 - k);
      alive++;
    }
    this.stats.dustActive = alive;
    const life = P.destinationMarkerMs / 1000;
    for (const m of this.markers) {
      m.t += dt;
      m.mesh.scale.setScalar(this.reduced ? 1 : 1.25 - 0.25 * Math.min(1, (m.t / life) * 4));
    }
    for (const m of this.markers) if (m.t >= life) this.scene.remove(m.mesh);
    this.markers = this.markers.filter((m) => m.t < life);
    this.stats.markersActive = this.markers.length;
  }

  /** Apaga poeira e marcadores em curso (reinício). */
  reset(): void {
    for (const p of this.puffs) { p.t = p.life; p.mesh.visible = false; }
    for (const m of this.markers) this.scene.remove(m.mesh);
    this.markers = [];
    this.stats.dustActive = 0; this.stats.markersActive = 0;
  }

  dispose(): void {
    this.reset();
    for (const p of this.puffs) { this.scene.remove(p.mesh); p.mat.dispose(); }
    this.geo.dispose(); this.markerGeo.dispose();
    this.markerMat.dispose(); this.markerMatEarth.dispose();
  }
}
