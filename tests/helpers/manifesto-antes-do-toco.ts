import cfg from '../../data/toco-pintado-piloto.json';
/** Remove apenas a insercao exata autorizada; todos os outros bytes continuam na guarda historica. */
export function manifestoAntesDoToco(bytes: Uint8Array): Uint8Array {
  const texto = Buffer.from(bytes).toString('utf8');
  if (!texto.includes('"id": "tree_stump"')) return bytes;
  const eol = texto.includes('\r\n') ? '\r\n' : '\n';
  const bloco = ',' + eol + JSON.stringify(cfg.entradaNormal, null, 2).split('\n').map(l => '    ' + l).join(eol);
  const i = texto.indexOf(bloco);
  if (i < 0 || texto.indexOf(bloco, i + bloco.length) >= 0) throw new Error('Insercao do toco divergente ou duplicada');
  const anterior = texto.slice(0,i) + texto.slice(i+bloco.length);
  if (JSON.parse(anterior).assets.some((e: {readonly id:string}) => e.id === 'tree_stump')) throw new Error('Toco extra no manifesto anterior');
  return Buffer.from(anterior, 'utf8');
}
