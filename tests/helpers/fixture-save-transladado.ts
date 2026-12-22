/** Adapta a fixture de teste ao mundo deslocado; não migra saves de produção. */
interface TamanhoDoMundo {
  readonly largura: number;
  readonly altura: number;
}
interface MundoDaFixture extends TamanhoDoMundo {
  readonly id: string;
  readonly hash: string;
}

/** Todo `gx`/`gy` e toda chave ou valor "gx,gy" do valor, andados de +K. */
export function deslocar(valor: unknown, k: number): unknown {
  if (Array.isArray(valor)) return valor.map((v: unknown) => deslocar(v, k));
  if (typeof valor === 'string' && /^\d+,\d+$/.test(valor)) {
    const [x, y] = valor.split(',').map(Number);
    return `${x! + k},${y! + k}`;
  }
  if (valor === null || typeof valor !== 'object') return valor;
  return Object.fromEntries(Object.entries(valor).map(([chave, v]) => {
    const chaveNova = /^\d+,\d+$/.test(chave) ? deslocar(chave, k) as string : chave;
    return [chaveNova, (chave === 'gx' || chave === 'gy') && typeof v === 'number' ? v + k : deslocar(v, k)];
  }));
}

export function fixtureSaveTransladado(texto: string, origem: MundoDaFixture, destino: MundoDaFixture, k: number): string {
  const envelope = JSON.parse(texto) as { mapa: string; hashDoMapa: string; estado: Record<string, unknown> };
  if (envelope.mapa !== origem.id || envelope.hashDoMapa !== origem.hash) {
    throw new Error('fixture transladada: save incompatível com o mapa versionado');
  }
  if (!Number.isInteger(k) || k < 0 || destino.id !== origem.id
    || destino.largura !== origem.largura + k || destino.altura !== origem.altura + k) {
    throw new Error('fixture transladada: deslocamento ou dimensões incompatíveis');
  }
  const estado = estadoTransladado(envelope.estado, origem, destino, k);
  return JSON.stringify({ ...envelope, hashDoMapa: destino.hash, estado });
}

/** O `GameState` inteiro no mundo deslocado: as posicoes e a mascara do que cada lado descobriu. */
export function estadoTransladado(
  original: Record<string, unknown>, origem: TamanhoDoMundo, destino: TamanhoDoMundo, k: number,
): Record<string, unknown> {
  const descoberto = original['descoberto'] as Record<string, number[]> | undefined;
  const estado = deslocar(original, k) as Record<string, unknown>;
  if (descoberto !== undefined) {
    estado['descoberto'] = Object.fromEntries(Object.entries(descoberto).map(([lado, palavras]) => {
      const novas = Array<number>(Math.ceil(destino.largura * destino.altura / 32)).fill(0);
      for (let i = 0; i < origem.largura * origem.altura; i++) {
        if (((palavras[i >>> 5] ?? 0) & (1 << (i & 31))) === 0) continue;
        const x = i % origem.largura + k;
        const y = Math.floor(i / origem.largura) + k;
        const indice = y * destino.largura + x;
        novas[indice >>> 5] = (novas[indice >>> 5]! | (1 << (indice & 31))) >>> 0;
      }
      return [lado, novas];
    }));
  }
  return estado;
}

/** O caminho de volta: o estado jogado no mundo deslocado, contado do canto do mundo versionado. A faixa nova fica de fora. */
export function estadoDeVolta(
  estado: Record<string, unknown>, origem: TamanhoDoMundo, destino: TamanhoDoMundo, k: number,
): Record<string, unknown> {
  const descoberto = estado['descoberto'] as Record<string, number[]> | undefined;
  const volta = deslocar(estado, -k) as Record<string, unknown>;
  if (descoberto !== undefined) {
    volta['descoberto'] = Object.fromEntries(Object.entries(descoberto).map(([lado, palavras]) => {
      const novas = Array<number>(Math.ceil(origem.largura * origem.altura / 32)).fill(0);
      for (let i = 0; i < origem.largura * origem.altura; i++) {
        const indice = (Math.floor(i / origem.largura) + k) * destino.largura + (i % origem.largura) + k;
        if (((palavras[indice >>> 5] ?? 0) & (1 << (indice & 31))) !== 0) novas[i >>> 5] = (novas[i >>> 5]! | (1 << (i & 31))) >>> 0;
      }
      return [lado, novas];
    }));
  }
  return volta;
}
