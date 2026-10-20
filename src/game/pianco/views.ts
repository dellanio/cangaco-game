import * as THREE from "three";
import type { World } from "../../sim/world";
import type { SimEvent } from "../../sim/types";
import { contactShadow } from "../../render/contact";
import { roleHex } from "../../render/materials";
import tuning from "../../../tuning/game.json";
import { forge, type AnimName } from "./forge";
import { makeGlbChar, hasModel, type ViewChar } from "./glbChar";
import { makeSpriteChar, sheetReady, activeProfile, useProfile } from "./spriteChar";
import { axeFighter, rebel } from "./characters";
import { PiancoFx } from "./fx";

interface View {
  id: number; kind: string; instance: string; ch: ViewChar; group: THREE.Group; ring: THREE.Mesh; sel: THREE.Mesh; flash: THREE.Mesh;
  dead: boolean; deadT: number; facing: number; selT: number;
  /** s de apresentação desde o início do flash local; `Infinity` = apagado. */
  flashT: number; lastFlashAt: number; stepIdx: number; stepSide: number; lastX: number; lastZ: number;
}

const SPECS = { axe_fighter: axeFighter, rebel } as const;
import { CABRA_URL } from "./models";
const CABRA_TOP_Y = 2.2;
const P = tuning.presentation;
const STEP_RATE = 1.4 * 0.9 * 2; // passos por segundo de apresentação (ciclo de marcha de forge.pose: uma passada a cada π de fase)

/** Sincroniza entidades da sim com personagens forjados. Cadáveres ficam (sem colisão) e `anim(id)` reporta "morrer" (D-017). */
export class PiancoViews {
  readonly views = new Map<number, View>();
  readonly reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  readonly fx: PiancoFx;
  /** Quantas vezes a apresentação foi recriada por reinício da sim (prova do ciclo de vida). */
  epoch = 0;
  private time = 0;
  /** Diagnóstico (?lab): congela clipe/instante para folhas de poses e comparativos. */
  labPose: { anim: AnimName; t: number } | null = null;
  /** Câmera e perfil ativos (HP-C): definem a direção do sprite e qual sheet fica na GPU. */
  camera: THREE.Camera | null = null;
  profile: (() => string) | null = null;
  constructor(private scene: THREE.Scene) { this.fx = new PiancoFx(scene, this.reduced); }

  private make(id: number, kind: keyof typeof SPECS, side: number, instance: string, facing: number): View {
    // V2-REF (D-030): a Cabra vem do GLB próprio feito no Blender; o Retirante segue procedural (contexto R3, fora da aprovação de asset V2)
    // HP-C (AD-V2-08): a Cabra é o sheet pré-renderizado do perfil ativo; o GLB (HP-B) só entra se o sheet não carregar (fallback)
    const ch: ViewChar = kind === "axe_fighter" ? (sheetReady() || !hasModel(CABRA_URL) ? makeSpriteChar(CABRA_TOP_Y) : makeGlbChar(CABRA_URL, CABRA_TOP_Y)) : forge(SPECS[kind]);
    const group = new THREE.Group();
    group.add(ch.object);
    const col = roleHex(side === 0 ? "player" : "enemy");
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.47, 0.53, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; ring.renderOrder = -1;
    const sel = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.68, 32), new THREE.MeshBasicMaterial({ color: roleHex("paper"), transparent: true, opacity: 0.95, depthWrite: false }));
    sel.rotation.x = -Math.PI / 2; sel.position.y = 0.022; sel.visible = false; sel.renderOrder = -1;
    // flash local de acerto: casca de papel sobre o tronco, mistura 25% por 60 ms (game-feel.md)
    const flashGeo = new THREE.SphereGeometry(1, 12, 8);
    const flash = new THREE.Mesh(flashGeo, new THREE.MeshBasicMaterial({ color: roleHex("paper"), transparent: true, opacity: P.flashMaterialMix, depthWrite: false }));
    flash.scale.set(0.42, 0.78, 0.34); flash.position.y = 1.15; flash.visible = false; flash.renderOrder = 2;
    group.add(ring, sel, flash);
    contactShadow(group, 0.3);
    group.userData.entityId = id; group.userData.kind = kind; group.userData.instance = instance;
    group.userData.topY = ch.topY;
    group.rotation.y = facing;
    this.scene.add(group);
    return { id, kind, instance, ch, group, ring, sel, flash, dead: false, deadT: 0, facing, selT: 1, flashT: Infinity, lastFlashAt: -1e9, stepIdx: 0, stepSide: 1, lastX: Number.NaN, lastZ: Number.NaN };
  }

  /** Remove a view da cena e libera o que é só dela. Materiais compartilhados (cache de materials.ts e contorno) ficam. */
  private disposeView(v: View): void {
    this.scene.remove(v.group);
    v.ch.dispose?.();
    v.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        if (!m.userData.sharedGeo) m.geometry.dispose();
        const own = m === v.ring || m === v.sel || m === v.flash || m.userData.contactShadow;
        if (own) (m.material as THREE.Material).dispose();
      }
      const sk = o as THREE.SkinnedMesh;
      if (sk.isSkinnedMesh) sk.skeleton.dispose();
    });
  }

  /** Descarta todas as views e efeitos (reinício da sim). Sem isso, `dead`/`deadT` do jogo anterior vazavam para o novo. */
  clear(): void {
    for (const v of this.views.values()) this.disposeView(v);
    this.views.clear();
    this.fx.reset();
    this.epoch++;
  }

  sync(world: World, dt: number): void {
    this.time += dt;
    if (this.profile && this.profile() !== activeProfile()) void useProfile(this.profile());
    const selected = String(world.state.selected ?? "");
    for (const e of world.entities.values()) {
      let v = this.views.get(e.id);
      // defesa: mesmo id reaproveitado por outra unidade, ou cadáver cuja entidade voltou a existir → recria
      if (v && (v.dead || v.instance !== String(e.data.instance) || v.kind !== e.kind)) { this.disposeView(v); this.views.delete(e.id); v = undefined; }
      if (!v) { v = this.make(e.id, e.kind as keyof typeof SPECS, Number(e.data.side), String(e.data.instance), Number(e.data.facing)); this.views.set(e.id, v); }
      v.group.position.set(e.pos.x, 0, e.pos.z);
      const target = Number(e.data.facing);
      let d = target - v.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      v.facing += d * Math.min(1, dt * 14);
      v.group.rotation.y = v.facing;
      const isSel = v.instance === selected;
      if (isSel && !v.sel.visible) v.selT = 0;
      v.sel.visible = isSel;
      v.selT = Math.min(1, v.selT + dt / (P.selectionEaseMs / 1000));
      v.sel.scale.setScalar(P.selectionStartScale + (1 - P.selectionStartScale) * v.selT);
      const actT = Number(e.data.actT), hitT = Number(e.data.hitT);
      const walking = Boolean(e.data.moving) && String(e.data.act) !== "attack";
      let anim: AnimName = walking ? "walk" : "idle";
      let t = this.time;
      if (String(e.data.act) === "attack" && actT < tuning.combat.cadenceGameSeconds) { anim = "attack"; t = actT / tuning.combat.cadenceGameSeconds; }
      // a reação de acerto é sobreposição: soma-se à base (idle, marcha ou ataque), não a substitui
      const hitOverlay = !this.reduced && hitT < P.hitReactionMs / 1000 ? hitT : undefined;
      if (this.labPose) { anim = this.labPose.anim; t = this.labPose.t; }
      v.ch.pose(anim, t, { speed: 1.4, hitT: hitOverlay });
      if (this.camera) v.ch.orient?.(this.camera, v.group);
      // poeira: 1 emissão por passo, só em marcha
      // só poeira se o pé realmente andou desde o último frame (pausa/timeScale 0 não levanta poeira)
      const moved = Math.hypot(e.pos.x - v.lastX, e.pos.z - v.lastZ) > 1e-4;
      v.lastX = e.pos.x; v.lastZ = e.pos.z;
      if (walking && moved && !this.reduced) {
        const idx = Math.floor(this.time * STEP_RATE);
        if (idx !== v.stepIdx) {
          v.stepIdx = idx; v.stepSide = -v.stepSide;
          const fx = Math.cos(v.facing) * 0.14 * v.stepSide, fz = -Math.sin(v.facing) * 0.14 * v.stepSide;
          this.fx.dust(e.pos.x + fx, e.pos.z + fz, this.time);
        }
      }
      // flash local: visível enquanto flashT < flashMs (sempre ao menos um frame), contado em tempo de apresentação
      v.flash.visible = this.fx.enabled && v.flashT < P.flashMs / 1000;
      if (v.flashT !== Infinity) v.flashT += dt;
    }
    // removidos da sim: tombam e permanecem como cadáver
    for (const v of this.views.values()) {
      if (world.entities.has(v.id)) continue;
      v.dead = true;
      v.deadT += dt;
      v.ring.visible = false; v.sel.visible = false;
      v.flash.visible = false;
      v.ch.pose("die", this.reduced ? 9 : v.deadT);
      if (this.camera) v.ch.orient?.(this.camera, v.group);
    }
    this.fx.update(dt);
  }

  /** Animação corrente de um combatente (window.__game.anim): inclui "morrer" depois da remoção lógica. */
  anim(id: number, world: World): string {
    const v = this.views.get(id);
    if (!v) return "";
    if (v.dead) return "morrer";
    const e = world.entities.get(id);
    if (!e) return "morrer";
    if (String(e.data.act) === "attack" && Number(e.data.actT) < tuning.combat.cadenceGameSeconds) return "atacar";
    if (Number(e.data.hitT) < P.hitReactionMs / 1000) return "levar-golpe";
    return Boolean(e.data.moving) ? "andar" : "parado";
  }

  /** Eventos da sim → apresentação. `reset` recria tudo ANTES do sync do mesmo frame. */
  onEvents(events: SimEvent[], world: World): void {
    for (const ev of events) {
      if (ev.type === "reset") { this.clear(); continue; }
      if (ev.type === "hit" && ev.id !== undefined) {
        const v = this.views.get(ev.id);
        if (!v || this.reduced) continue;
        if (this.time - v.lastFlashAt < P.flashCooldownMs / 1000) { this.fx.stats.flashesSuppressed++; continue; } // ≤ 2 Hz
        v.lastFlashAt = this.time; v.flashT = 0; this.fx.stats.flashesStarted++; this.fx.lastAt.flash = this.time;
      }
      if (ev.type === "order") {
        if (Array.isArray(ev.tile)) this.fx.marker(Number(ev.tile[0]), Number(ev.tile[1]), this.time);
        else if (typeof ev.target === "string") {
          const tgt = [...world.entities.values()].find((e) => e.data.instance === ev.target);
          if (tgt) this.fx.marker(tgt.pos.x, tgt.pos.z, this.time, true);
        }
      }
    }
  }

  pickables(): THREE.Object3D[] { return [...this.views.values()].filter((v) => !v.dead).map((v) => v.group); }

  /** Estado real da apresentação (window.__game.presentation): prova do ciclo de vida para o harness e os testes. */
  presentation(world: World) {
    return {
      epoch: this.epoch,
      time: Math.round(this.time * 1000) / 1000,
      deathSettleS: P.deathMs / 1000,
      views: [...this.views.values()].map((v) => ({
        id: v.id, instance: v.instance, kind: v.kind, dead: v.dead, deadT: Math.round(v.deadT * 1000) / 1000,
        settled: v.dead && v.deadT >= P.deathMs / 1000, ringVisible: v.ring.visible, selVisible: v.sel.visible,
        pickable: !v.dead, flashVisible: v.flash.visible, anim: this.anim(v.id, world), inSim: world.entities.has(v.id),
      })),
      fx: { ...this.fx.stats, lastAt: { ...this.fx.lastAt } },
    };
  }

  /**
   * Âncora do HP: topo do chapéu no ponto MAIS ALTO da silhueta em tela, ou seja, o fundo da copa (0,2 u afastado da câmera),
   * para o "8 px acima do chapéu" nunca encostar na aba nem na copa.
   */
  headWorld(v: View, camera: THREE.Camera): THREE.Vector3 {
    const fwd = camera.getWorldDirection(new THREE.Vector3()); fwd.y = 0;
    if (fwd.lengthSq() > 1e-6) fwd.normalize();
    return new THREE.Vector3(v.group.position.x + fwd.x * 0.2, v.ch.topY, v.group.position.z + fwd.z * 0.2);
  }
}
