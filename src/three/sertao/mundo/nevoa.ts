// A nevoa na placa: R o que o lado local ve agora, G o que ja descobriu. Amolece no espaco e no tempo, para a vista abrir
// como quem levanta um pano, e nao em quadrados.
import { DataTexture, LinearFilter, RGBAFormat, UnsignedByteType } from 'three';
import type { VisaoLocal } from '../ponte/visao-local';

/** Segundos para um canto recem-visto clarear de todo. */
const ABRE_EM = 0.45;

export interface Nevoa { readonly textura: DataTexture; sincronizar(v: VisaoLocal): void; desenhar(deltaMs: number): void; reiniciar(): void; descartar(): void }

// Distância à terra descoberta em duas passagens. O eixo custa 32 e a
// diagonal 45. A saturação em oito células limita a extensão da aquarela.
export function distanciaDaOrla(fonte: Uint8Array, largura: number, d: Uint8Array): void {
  for (let i = 0; i < d.length; i++) d[i] = fonte[i] ? 0 : 255;
  for (const passo of [1, -1]) {
    for (let i = passo > 0 ? 0 : d.length - 1; i >= 0 && i < d.length; i += passo) {
      if (!d[i]) continue;
      const x = i % largura, linha = i - passo * largura;
      let valor = d[i]!;
      if (x > 0 && passo > 0 || x < largura - 1 && passo < 0) valor = Math.min(valor, d[i - passo]! + 32);
      if (linha >= 0 && linha < d.length) {
        valor = Math.min(valor, d[linha]! + 32);
        if (x > 0) valor = Math.min(valor, d[linha - 1]! + 45);
        if (x < largura - 1) valor = Math.min(valor, d[linha + 1]! + 45);
      }
      d[i] = valor;
    }
  }
}

export function criarNevoa(largura: number, altura: number): Nevoa {
  const n = largura * altura;
  const alvo = new Float32Array(n * 2);
  const agora = new Float32Array(n * 2);
  const dados = new Uint8Array(n * 4);
  const orla = new Uint8Array(n);
  function gravar(i: number): void { dados[(i >> 1) * 4 + (i & 1)] = agora[i]!; }
  const textura = new DataTexture(dados, largura, altura, RGBAFormat, UnsignedByteType);
  textura.magFilter = textura.minFilter = LinearFilter;
  textura.unpackAlignment = 1;
  let geracao = -1;
  let andando = false;
  let primeira = true;
  function borrar(fonte: Uint8Array, canal: number): void {
    for (let y = 0; y < altura; y += 1) for (let x = 0; x < largura; x += 1) {
      const xe = x > 0 ? x - 1 : x; const xd = x < largura - 1 ? x + 1 : x;
      const yn = (y > 0 ? y - 1 : y) * largura; const ys = (y < altura - 1 ? y + 1 : y) * largura; const ym = y * largura;
      alvo[(ym + x) * 2 + canal] = (fonte[yn + xe]! + fonte[yn + xd]! + fonte[ys + xe]! + fonte[ys + xd]!
        + (fonte[yn + x]! + fonte[ys + x]! + fonte[ym + xe]! + fonte[ym + xd]!) * 2 + fonte[ym + x]! * 4) * (255 / 16);
    }
  }
  return {
    textura,
    sincronizar(v) {
      if (v.geracao === geracao) return;
      geracao = v.geracao;
      borrar(v.visivel, 0);
      borrar(v.descoberto, 1);
      distanciaDaOrla(v.descoberto, largura, orla);
      for (let i = 0; i < n; i++) {
        dados[i * 4 + 2] = orla[i]!;
        dados[i * 4 + 3] = v.descoberto[i] ? 255 : 0;
      }
      andando = true;
      if (primeira) { agora.set(alvo); primeira = false; for (let i = 0; i < agora.length; i += 1) gravar(i); textura.needsUpdate = true; andando = false; }
    },
    desenhar(deltaMs) {
      if (!andando) return;
      const passo = (255 * deltaMs) / 1000 / ABRE_EM;
      let falta = false;
      for (let i = 0; i < agora.length; i += 1) {
        const d = alvo[i]! - agora[i]!;
        if (d === 0) continue;
        if (Math.abs(d) <= passo) agora[i] = alvo[i]!; else { agora[i] = agora[i]! + Math.sign(d) * passo; falta = true; }
        gravar(i);
      }
      textura.needsUpdate = true;
      andando = falta;
    },
    reiniciar() { geracao = -1; primeira = true; andando = false; alvo.fill(0); agora.fill(0); dados.fill(0); textura.needsUpdate = true; },
    descartar() { textura.dispose(); },
  };
}
