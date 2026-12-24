// serve a copia compilada do jogo, so nesta maquina: node serve-jogo.mjs <pasta> <porta>
import { createServer } from 'node:http'; import { createReadStream, statSync } from 'node:fs'; import { extname, join, normalize, sep } from 'node:path';
const [pasta, porta] = [normalize(process.argv[2]), Number(process.argv[3])];
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.bin': 'application/octet-stream' };
const responde = (q, r) => {
  let c; try { c = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
  if (c === '/') { r.writeHead(302, { location: '/sertao.html' }).end(); return; }
  const f = normalize(join(pasta, c)); let s; try { s = f.startsWith(pasta + sep) ? statSync(f) : null; } catch { s = null; }
  if (!s?.isFile()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TIPO[extname(f)] ?? 'application/octet-stream', 'content-length': s.size, 'cache-control': 'no-cache' });
  if (q.method === 'HEAD') r.end(); else createReadStream(f).pipe(r);
};
for (const h of ['127.0.0.1', '::1']) createServer(responde).listen(porta, h, () => console.log(`pronto em ${h}:${porta}`));
