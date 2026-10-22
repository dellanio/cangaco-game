import * as T from 'three';
import agua from '../../../data/agua.json';
import type { GameState, RecursoNoTile } from '../../sim/state';
import type { TerrenoDeMapa } from '../../sim/data/types';
import { gameData } from '../../sim/data';
import { ehTransponivel, tipoDoTile } from '../../sim/mapa';
import { tileAndavel } from '../../sim/pathfinding';
import { recursoBloqueiaPasso } from '../../sim/recursos';
import { terrenoDeRender } from '../../render/mapa';
import { varianteDaAgua } from '../../render/agua-viva';
import type { RenderLayer } from './contracts';

/** What the original grid says about one tile. Every field comes from sim/render functions. */
export interface TileReading {
  readonly gx: number;
  readonly gy: number;
  /** Same index/vocabulary as the A* (`TERRENOS_DE_MAPA`). */
  readonly terrain: TerrenoDeMapa | null;
  /** `terrain.intransponivel` (map only). */
  readonly passableTerrain: boolean;
  /** `tileAndavel(state, tile, 'livre')`: terrain + standing resource + building footprints. */
  readonly walkable: boolean;
  readonly resource: RecursoNoTile | null;
  readonly resourceBlocksStep: boolean;
  /** Original screen variant from data/agua.json; null on non-water tiles. */
  readonly waterVariant: string | null;
}

export interface TerrainLayer extends RenderLayer {
  readonly mesh: T.Mesh;
  readonly width: number;
  readonly height: number;
  /** Water tiles counted from the original terrain codes. */
  readonly waterTiles: number;
  /** No water/terrain 3D art exists yet: flat theme colours, explicitly a proxy. */
  readonly art: 'proxy:cor-do-tema';
  describeTile(gx: number, gy: number): TileReading | null;
}

const WATER = terrenoDeRender.tipos.indexOf('agua');

/** Ground plane, 1 texel per tile, colours from theme-sertao.json through `terrenoDeRender`.
 * Read-only: never darkens for fog (the MIG-004-B fog overlay is the only dimming). */
export function createTerrainLayer(scene: T.Scene): TerrainLayer {
  const { largura: width, altura: height, codigos, cores } = terrenoDeRender;
  const pixels = new Uint8Array(width * height * 4);
  const palette = cores.map(c => new T.Color(c));
  let waterTiles = 0;
  for (let i = 0; i < width * height; i++) {
    const code = codigos[i] ?? 0;
    if (code === WATER) waterTiles++;
    const c = palette[code] ?? palette[0]!;
    // Colours are sRGB hex; store sRGB bytes and tag the texture as sRGB.
    const [r, g, b] = [c.r, c.g, c.b].map(v => Math.round(T.MathUtils.clamp(v, 0, 1) * 255));
    pixels[i * 4] = r!; pixels[i * 4 + 1] = g!; pixels[i * 4 + 2] = b!; pixels[i * 4 + 3] = 255;
  }
  const texture = new T.DataTexture(pixels, width, height, T.RGBAFormat);
  // Tiles are discrete in Phaser too: nearest keeps grid edges readable, no blur between water and land.
  texture.magFilter = texture.minFilter = T.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  const geometry = new T.PlaneGeometry(width, height).rotateX(-Math.PI / 2);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const material = new T.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0 });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'mig-terrain-ground';
  mesh.position.set(width / 2, 0, height / 2);
  mesh.receiveShadow = true;
  mesh.userData.migArt = 'proxy:cor-do-tema';
  scene.add(mesh);
  let state: GameState | null = null, disposed = false;
  return {
    mesh, width, height, waterTiles, art: 'proxy:cor-do-tema',
    describeTile(gx, gy) {
      if (!Number.isInteger(gx) || !Number.isInteger(gy) || gx < 0 || gy < 0 || gx >= width || gy >= height) return null;
      const terrain = tipoDoTile(gx, gy);
      const resource = state?.recursos[`${gx},${gy}`] ?? null;
      return {
        gx, gy, terrain,
        passableTerrain: ehTransponivel(gx, gy),
        walkable: state !== null && tileAndavel(state, { gx, gy }, 'livre', gameData),
        resource,
        resourceBlocksStep: recursoBloqueiaPasso(resource),
        waterVariant: terrain === 'agua' ? varianteDaAgua(agua, state?.tick ?? 0, gx, gy) : null,
      };
    },
    sync(_previous, current) { state = current; },
    draw() { /* static ground; nothing per frame */ },
    reset() { state = null; },
    dispose() {
      if (disposed) return;
      disposed = true; state = null;
      mesh.removeFromParent(); geometry.dispose(); material.dispose(); texture.dispose();
    },
  };
}
