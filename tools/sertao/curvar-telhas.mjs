// Após gerar_predios.py, execute na raiz: node tools/sertao/curvar-telhas.mjs
// e depois node tools/sertao/manifesto.mjs. Só processa originais sem relevo.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const pasta = 'public/sertao-novo/predios/';
const nomes = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', COLOR_0: 'aTom', _DADOS: 'aDados', _MARCA: 'aMarca' };
const inteiro = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const alinhar = n => (4 - n % 4) % 4;

function gravar(doc, niveis) {
  const blocos = [];
  let tamanho = 0;
  function por(id, atributo) {
    const a = doc.accessors[id], vista = doc.bufferViews[a.bufferView];
    const b = Buffer.from(atributo.array.buffer, atributo.array.byteOffset, atributo.array.byteLength);
    a.count = atributo.count;
    vista.byteOffset = tamanho;
    vista.byteLength = b.length;
    blocos.push(b, Buffer.alloc(alinhar(b.length)));
    tamanho += b.length + alinhar(b.length);
  }
  for (const [i, no] of doc.nodes.entries()) {
    const p = doc.meshes[no.mesh].primitives[0], g = niveis[i];
    for (const [nome, id] of Object.entries(p.attributes)) {
      const atributo = g.getAttribute(nomes[nome]);
      if (!atributo) throw new Error('Atributo desconhecido ' + nome);
      por(id, atributo);
    }
    g.computeBoundingBox();
    const pos = doc.accessors[p.attributes.POSITION];
    pos.min = g.boundingBox.min.toArray();
    pos.max = g.boundingBox.max.toArray();
    doc.accessors[p.indices].componentType = g.index.array instanceof Uint16Array ? 5123 : 5125;
    por(p.indices, g.index);
  }
  doc.buffers[0].byteLength = tamanho;
  doc.asset.extras = { ...doc.asset.extras, telhas: 1 };
  const json = Buffer.from(JSON.stringify(doc));
  const n = json.length + alinhar(json.length);
  return Buffer.concat([Buffer.from('glTF'), inteiro(2), inteiro(28 + n + tamanho),
    inteiro(n), Buffer.from('JSON'), json, Buffer.alloc(n - json.length, 32),
    inteiro(tamanho), inteiro(0x004e4942), ...blocos]);
}

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null } });
try {
  const { lerGlb } = await vite.ssrLoadModule('/src/three/sertao/materia/glb.ts');
  const { curvarTelhas } = await vite.ssrLoadModule('/tools/sertao/arte/telhas.ts');
  for (const nome of readdirSync(pasta).filter(f => f.endsWith('.glb'))) {
    const original = readFileSync(pasta + nome);
    const doc = JSON.parse(original.subarray(20, 20 + original.readUInt32LE(12)).toString());
    if (doc.asset.extras?.telhas) continue;
    const m = lerGlb(new Uint8Array(original).buffer, nome);
    const niveis = m.niveis.map(curvarTelhas);
    if (niveis.every((g, i) => g === m.niveis[i])) continue;
    const bytes = gravar(doc, niveis);
    const volta = lerGlb(new Uint8Array(bytes).buffer, nome);
    for (const [i, g] of volta.niveis.entries()) {
      for (const [chave, a] of Object.entries({ ...g.attributes, index: g.index })) {
        const esperado = chave === 'index' ? niveis[i].index : niveis[i].attributes[chave];
        if (!Buffer.from(a.array.buffer).equals(Buffer.from(esperado.array.buffer))) throw new Error(nome + ' ' + chave);
      }
    }
    console.log(nome, bytes.length, niveis.map(g => g.index.count / 3));
    writeFileSync(pasta + nome, bytes);
  }
} finally { await vite.close(); }
