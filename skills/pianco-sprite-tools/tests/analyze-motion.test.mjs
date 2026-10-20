import { spawnSync } from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { analyzeMotion, exportMotion } from '../scripts/analyze-motion.mjs';
import { encodePng } from '../scripts/png-rgba.mjs';

function fixture(run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pianco-motion-'));
  const image = { width: 40, height: 20, data: new Uint8Array(40 * 20 * 4) };
  for (let frame = 0; frame < 2; frame++) for (let y = 2; y <= 10; y++) for (let x = 2 + frame; x <= 6 + frame; x++) image.data.set([120, 180, 90, 255], (y * 40 + frame * 20 + x) * 4);
  fs.writeFileSync(path.join(dir, 'atlas.png'), encodePng(image));
  const spec = { id: 'fixture', frameSize: [20, 20], cycleSeconds: 0.8, view: { width: 100, height: 80, zoom: 2, footline: 10 },
    clips: [{ id: 'walk', atlas: 'atlas.png', frames: [0, 1].map(i => ({ sourceIndex: i, rect: { x: i * 20, y: 0, w: 20, h: 20 } })) }] };
  const resolved = path.resolve(dir), parent = path.resolve(os.tmpdir()) + path.sep;
  if (!resolved.startsWith(parent) || !path.basename(resolved).startsWith('pianco-motion-')) throw new Error('Diretorio temporario inesperado');
  try { return run(dir, spec); }
  finally {
    fs.rmSync(resolved, { recursive: true, force: true });
  }
}

test('mede a volta ultimo-primeiro sem aprovar naturalidade e nao infere apoio', () => fixture((dir, spec) => {
  const report = analyzeMotion(spec, dir), clip = report.clips[0];
  assert.equal(report.approved, false);
  assert.equal(report.naturalness, 'requires-human-review');
  assert.equal(clip.fps, 2.5);
  assert.equal(clip.transitions.length, 2);
  assert.deepEqual([clip.transitions[1].from, clip.transitions[1].to, clip.transitions[1].loopBoundary], [1, 0, true]);
  assert.equal(clip.transitions[1].centerDisplacementPx, 1);
  assert.ok(clip.transitions[0].silhouetteChange > 0);
  assert.equal(clip.transitions[0].feet.left.status, 'not-evaluated');
}));

test('mede deslize somente no apoio anotado de ambos os quadros', () => fixture((dir, spec) => {
  for (const [i, frame] of spec.clips[0].frames.entries()) { frame.support = 'left'; frame.landmarks = { leftFoot: { x: 4 + i, y: 10 } }; }
  let clip = analyzeMotion(spec, dir).clips[0];
  assert.equal(clip.transitions[0].feet.left.displacementPx, 1);
  spec.clips[0].frames[1].support = 'right';
  clip = analyzeMotion(spec, dir).clips[0];
  assert.equal(clip.transitions[0].feet.left.status, 'not-evaluated');
}));

test('recusa duracao, indice repetido, recorte e marco invalidos', () => fixture((dir, spec) => {
  for (const mutate of [s => { s.cycleSeconds = 0; }, s => { s.clips[0].frames[1].sourceIndex = 0; },
    s => { s.clips[0].frames[1].rect.x = 30; }, s => { s.clips[0].frames[0].landmarks = { leftFoot: { x: 20, y: 10 } }; }]) {
    const changed = globalThis.structuredClone(spec); mutate(changed);
    assert.throws(() => analyzeMotion(changed, dir));
  }
}));

test('detecta imagem duplicada mesmo com indices diferentes', () => fixture((dir, spec) => {
  spec.clips[0].frames[1].rect = { ...spec.clips[0].frames[0].rect };
  const clip = analyzeMotion(spec, dir).clips[0];
  assert.deepEqual(clip.exactDuplicates, [[0, 1]]);
}));

test('exporta GIFs e PNGs reais preservando a fonte e a ordem', () => fixture((dir, spec) => {
  const sourceBefore = fs.readFileSync(path.join(dir, 'atlas.png'));
  const file = path.join(dir, 'spec.json'), output = path.join(dir, 'out');
  fs.writeFileSync(file, JSON.stringify(spec));
  exportMotion(file, output);
  assert.equal(fs.readFileSync(path.join(output, 'walk.gif')).subarray(0, 6).toString(), 'GIF89a');
  assert.ok(fs.statSync(path.join(output, 'walk-diagnostico.gif')).size > 0);
  assert.ok(fs.existsSync(path.join(output, 'walk-frames/001.png')));
  const report = JSON.parse(fs.readFileSync(path.join(output, 'movimento.json'), 'utf8'));
  assert.deepEqual(report.clips[0].frames.map(f => f.sourceIndex), [0, 1]);
  assert.deepEqual(fs.readFileSync(path.join(dir, 'atlas.png')), sourceBefore);
}));



test('preserva800ms com preparacao de300ms e golpe de500ms sem fabricar quadros', () => fixture((dir, spec) => {
  spec.clips[0].frames[0].durationMs = 300;
  spec.clips[0].frames[1].durationMs = 500;
  const file = path.join(dir, 'timing.json'), output = path.join(dir, 'timed');
  fs.writeFileSync(file, JSON.stringify(spec));
  exportMotion(file, output);
  const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'packet=duration_time', '-of', 'json', path.join(output, 'walk.gif')], { encoding: 'utf8' });
  assert.equal(probe.status, 0, probe.stderr);
  assert.deepEqual(JSON.parse(probe.stdout).packets.map(p => Number(p.duration_time)), [0.3, 0.5]);
  spec.clips[0].frames[1].durationMs = 400;
  assert.throws(() => analyzeMotion(spec, dir));
}));
