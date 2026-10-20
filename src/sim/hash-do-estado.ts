/**
 * J-SAVE-GRAVACAO-E-HASH — o hash do estado, para conferir que duas maquinas (ou uma
 * gravacao e a partida original) estao no mesmo ponto. Puro, sem DOM.
 *
 * O recorte e o do `salvar()` (o `GameState` inteiro) sem `events`, que sao efemeros do
 * tick. A serializacao e canonica: chaves ordenadas por unidade de codigo (igual em todo
 * motor), arrays na ordem, campo `undefined` omitido (como o `JSON.stringify` do save faz),
 * numeros pelo `JSON.stringify` (ida e volta exata). Assim o estado carregado de um save e o
 * estado jogado, montados em ordens de chave diferentes, dao o mesmo hash.
 */
import type { GameState } from './state';

export function serializacaoCanonica(valor: unknown): string {
  if (valor === null || typeof valor !== 'object') {
    return JSON.stringify(valor) ?? 'null';
  }
  if (Array.isArray(valor)) {
    return `[${valor.map((v) => serializacaoCanonica(v)).join(',')}]`;
  }
  const o = valor as Record<string, unknown>;
  const partes: string[] = [];
  for (const chave of Object.keys(o).sort()) {
    if (o[chave] === undefined) continue;
    partes.push(`${JSON.stringify(chave)}:${serializacaoCanonica(o[chave])}`);
  }
  return `{${partes.join(',')}}`;
}

/** FNV-1a de 64 bits sobre as unidades de codigo, como dois inteiros de 32 (`Math.imul`). Hex de 16. */
function fnv64(texto: string): string {
  // primo FNV de 64 bits = 0x100000001b3; deslocamento 0xcbf29ce484222325
  let hi = 0xcbf29ce4;
  let lo = 0x84222325;
  for (let i = 0; i < texto.length; i += 1) {
    lo ^= texto.charCodeAt(i);
    // (hi:lo) * 0x100000001b3 mod 2^64, com 0x100000001b3 = (0x100 << 32) + 0x1b3
    const loBaixo = lo & 0xffff;
    const loAlto = lo >>> 16;
    const p = 0x1b3;
    const baixo = loBaixo * p;
    const alto = loAlto * p + (baixo >>> 16);
    const novoLo = ((alto & 0xffff) << 16) | (baixo & 0xffff);
    const carry = alto >>> 16;
    const novoHi = (Math.imul(hi, p) + carry + (lo << 8)) | 0;
    lo = novoLo >>> 0;
    hi = novoHi >>> 0;
  }
  return hi.toString(16).padStart(8, '0') + lo.toString(16).padStart(8, '0');
}

export function hashDoEstado(estado: GameState): string {
  const { events: _events, ...resto } = estado;
  return fnv64(serializacaoCanonica(resto));
}
