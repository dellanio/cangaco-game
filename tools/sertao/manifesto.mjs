// Refaz `public/sertao-novo/manifesto.json`: cada recurso com origem, ferramenta, script, licenca, creditos, triangulos e
// hash do arquivo. A origem de cada grupo vem de `tools/sertao/arte/origem.json`; arquivo sem origem declarada reprova.
// uso: node tools/sertao/manifesto.mjs            grava
//      node tools/sertao/manifesto.mjs --conferir  sai 1 se o manifesto do disco nao bate com os arquivos
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PASTA = path.join(RAIZ, 'public/sertao-novo');
const SAIDA = path.join(PASTA, 'manifesto.json');

/** Os triangulos de cada nivel de detalhe de um GLB, lidos do cabecalho JSON. */
export function triangulosDoGlb(bytes) {
  const tamanho = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + tamanho).toString('utf8'));
  return (json.nodes ?? []).filter((n) => n.mesh !== undefined).map((n) => json.meshes[n.mesh].primitives
    .reduce((s, p) => s + json.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0));
}

function arquivos(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(pasta, e.name);
    return e.isDirectory() ? arquivos(p) : p === SAIDA ? [] : [p];
  }).sort();
}

export function montarManifesto(origens) {
  const recursos = arquivos(PASTA).map((completo) => {
    const arquivo = path.relative(PASTA, completo).replaceAll('\\', '/');
    const [grupo] = arquivo.split('/');
    const nome = path.basename(arquivo, path.extname(arquivo));
    const origem = origens[arquivo] ?? origens[`${grupo}/*`];
    if (origem === undefined) throw new Error(`manifesto: '${arquivo}' sem origem em tools/sertao/arte/origem.json`);
    const bytes = readFileSync(completo);
    return {
      id: `${grupo}/${nome}`, grupo, nome, arquivo, creditos: 0, ...origem,
      ...(arquivo.endsWith('.glb') ? { triangulos: triangulosDoGlb(bytes) } : {}),
      bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
    };
  });
  return { _doc: 'Gerado por tools/sertao/manifesto.mjs. A pagina carrega so o que esta aqui.', recursos };
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const texto = `${JSON.stringify(montarManifesto(JSON.parse(readFileSync(path.join(RAIZ, 'tools/sertao/arte/origem.json'), 'utf8'))), null, 1)}\n`;
  if (process.argv.includes('--conferir')) {
    const igual = existsSync(SAIDA) && readFileSync(SAIDA, 'utf8').replaceAll('\r\n', '\n') === texto;
    console.log(igual ? 'manifesto confere' : 'manifesto desatualizado: rode node tools/sertao/manifesto.mjs');
    process.exit(igual ? 0 : 1);
  }
  writeFileSync(SAIDA, texto);
  console.log(`manifesto: ${JSON.parse(texto).recursos.length} recursos`);
}
