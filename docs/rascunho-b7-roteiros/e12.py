import sys; sys.path.insert(0,'..'); from ed import ed
# ---- nome da malha
ed('src/three/sertao/materia/familia-de-pecas.ts', [
("  constructor(cena: Scene, a: Ambiente, pecas: readonly PecaDaFamilia[]) {\n", "  constructor(cena: Scene, a: Ambiente, pecas: readonly PecaDaFamilia[], nome = 'pecas') {\n"),
("    this.lote.entrar(cena, this.material, this.profundidade);\n", "    this.lote.entrar(cena, this.material, this.profundidade).name = nome;\n"),
])
ed('src/three/sertao/mundo/mundo.ts', [
("    ...[...acervo.mercadorias].map(([nome, modelo]) => ({ nome, modelo, sombra: false })),\n  ]);\n", "    ...[...acervo.mercadorias].map(([nome, modelo]) => ({ nome, modelo, sombra: false })),\n  ], 'casas');\n"),
])
ed('src/three/sertao/mundo/vegetacao.ts', [
("({ nome, modelo, sombra: nome !== 'capim' })));\n", "({ nome, modelo, sombra: nome !== 'capim' })), 'plantas');\n"),
])
ed('src/three/sertao/predios/camada.ts', [
("  readonly ruinas: readonly Ruina[];\n", "  readonly ruinas: readonly Ruina[];\n  /** O nivel de detalhe do ultimo quadro. */\n  readonly nivel: number;\n"),
("    naTela, ruinas, prontos, obras, plantas, semModelo, fantasma: null,\n", "    naTela, ruinas, prontos, obras, plantas, semModelo, fantasma: null,\n    get nivel() { return nivel; },\n"),
])
# ---- foto.mjs: nomes por cima da pagina e so o contorno das casas
ed('tools/sertao/foto.mjs', [
("export const doCommit = () => ({", """/** Os nomes, numa folha por cima da pagina: `rotulos` em pontos da tela, `lado` numa coluna. Sem argumento, a folha sai. */
export const nomear = (aba, rotulos = [], lado = null) => aba.evaluate(({ lista, coluna }) => {
  document.querySelector('#folha-de-nomes')?.remove();
  if (lista.length === 0 && coluna === null) return;
  const folha = document.createElement('div');
  folha.id = 'folha-de-nomes';
  folha.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;font:600 12px/1.1 system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000';
  for (const r of lista) {
    const e = document.createElement('span');
    if (r.imagem !== undefined) { const i = document.createElement('img'); i.src = r.imagem; i.style.cssText = 'height:34px;display:block;margin:0 auto 2px'; e.append(i); }
    e.append(r.texto);
    e.style.cssText = `position:absolute;left:${r.x}px;top:${r.y}px;translate:-50% 0;white-space:nowrap;text-align:center`;
    folha.append(e);
  }
  if (coluna !== null) {
    const e = document.createElement('div');
    e.style.cssText = `position:absolute;left:${coluna.x}px;top:${coluna.y}px;width:${coluna.w}px;columns:2;background:#2a221be6;padding:8px;font-size:11px;line-height:1.35;box-sizing:border-box`;
    e.innerText = coluna.linhas.join('\\n');
    folha.append(e);
  }
  document.body.append(folha);
}, { lista: rotulos, coluna: lado });

/** So as casas, em preto sobre branco: sem luz, sem ceu e sem as outras malhas. `false` devolve tudo. */
export const contorno = (aba, ligado) => aba.evaluate(async (sim) => {
  const { desenhista } = window.__sertao.palco;
  const quadro = () => new Promise((r) => { window.requestAnimationFrame(r); });
  if (window.__cena === undefined) {
    const { render } = desenhista;
    desenhista.render = function guardar(cena, camera) { window.__cena = cena; desenhista.render = render; return render.call(desenhista, cena, camera); };
    for (let i = 0; i < 4 && window.__cena === undefined; i += 1) await quadro();
  }
  const cena = window.__cena;
  if (sim) {
    window.__antes = { fundo: cena.background, ceu: cena.environment, camadas: [] };
    cena.traverse((o) => { if (o !== cena && o.name !== 'casas') { window.__antes.camadas.push([o, o.layers.mask]); o.layers.disableAll(); } });
    cena.background = cena.background.clone().set('#ffffff'); cena.environment = null;
  } else {
    cena.background = window.__antes.fundo; cena.environment = window.__antes.ceu;
    for (const [o, mascara] of window.__antes.camadas) o.layers.mask = mascara;
  }
  for (let i = 0; i < 2; i += 1) await quadro();
}, ligado);

export const doCommit = () => ({"""),
("placa: palco.gpu, semModelo: [...palco.mundo.gente.semModelo],", "placa: palco.gpu, semModelo: [...palco.mundo.gente.semModelo, ...palco.mundo.predios.semModelo],"),
])
# ---- elenco usa a mesma folha
import re
p='tools/sertao/elenco.mjs'; s=open(p,encoding='utf8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
a=s.index("  /** Os nomes, numa folha por cima da pagina"); b=s.index("  async function prancha(")
s=s[:a]+s[b:]
s=s.replace("await nomear(rotulo.pontos.map(","await nomear(aba, rotulo.pontos.map(").replace("    await aba.evaluate(() => { document.querySelector('#folha-de-nomes')?.remove(); });\n","    await nomear(aba);\n").replace("fotografar, olhar, opcoes, sossegar }","fotografar, nomear, olhar, opcoes, sossegar }")
assert "nomear(aba, rotulo" in s and "await nomear(aba);" in s and "nomear, olhar" in s
open(p,'w',encoding='utf8',newline='').write(s.replace('\n','\r\n') if crlf else s)
