import sys; sys.path.insert(0,'..'); from ed import ed
ed('src/three/sertao/efeitos/efeitos.ts',[
 ("  let contas = zeradas();\n","  let contas = zeradas();\n  let poeiraDePasso = true;\n"),
 ("    poeiraDePasso: true,\n","    get poeiraDePasso() { return poeiraDePasso; },\n    set poeiraDePasso(sim) { poeiraDePasso = sim; },\n"),
 ("!this.poeiraDePasso && corre","!poeiraDePasso && corre")])
ed('src/three/sertao/partida.ts',[
 ("import { fileiraDaMira, reciboDoComando } from './sinais/recibo';","import { alvoDosComandos, fileiraDaMira, reciboDoComando } from './sinais/recibo';\nimport type { PerfilVivo } from './nucleo/perfil';"),
 ("  const palco = montarPalco({","  const palco: Palco = montarPalco({")])
ed('src/three/sertao/entrada.ts',[
 ("let som: { readonly preferencias: PreferenciasVivas; readonly opcoes: OpcoesDeSom; readonly dicas: DicasVivas } | null = null;\nfunction somDaPagina(): { readonly preferencias: PreferenciasVivas; readonly opcoes: OpcoesDeSom; readonly dicas: DicasVivas } {","interface Preferencias { readonly preferencias: PreferenciasVivas; readonly opcoes: OpcoesDeSom; readonly dicas: DicasVivas; readonly perfil: PerfilVivo }\nlet som: Preferencias | null = null;\nfunction somDaPagina(): Preferencias {"),
 ("  som = {\n    preferencias,\n    dicas,\n","  const perfil = criarPerfilVivo(gavetaDoNavegador());\n  som = {\n    preferencias,\n    dicas,\n    perfil,\n"),
 ("aoMudar: (l) => { dicas.ligar(l); } }, () => preferencias.atual),","aoMudar: (l) => { dicas.ligar(l); } }, () => preferencias.atual, [montarQualidade(perfil)]),"),
 ("import { montarCarregamento } from '../../ui/carregamento';","import { montarCarregamento } from '../../ui/carregamento';\nimport { criarPerfilVivo } from './nucleo/perfil';\nimport type { PerfilVivo } from './nucleo/perfil';\nimport { montarQualidade } from './interface/qualidade';"),
 ("guiada: escolha.modo === 'guiada', dicas, desfecho","guiada: escolha.modo === 'guiada', dicas, perfil, desfecho"),
 ("opcoesDeSom: opcoes, dicas, rede: partida","opcoesDeSom: opcoes, dicas, perfil, rede: partida")])
p='src/three/sertao/entrada.ts'; b=open(p,'rb').read().decode('utf8'); n=b.count('const { preferencias, opcoes, dicas } = somDaPagina();'); b=b.replace('const { preferencias, opcoes, dicas } = somDaPagina();','const { preferencias, opcoes, dicas, perfil } = somDaPagina();'); open(p,'wb').write(b.encode('utf8')); print(n)
ed('src/ui/opcoes-de-som.ts',[
 ("  atual: (() => PreferenciasDeSom) | null = null,\n","  atual: (() => PreferenciasDeSom) | null = null,\n  /** K-TELA-PERFIL-ALTO-E-LEVE — as linhas que so uma das paginas tem, antes do Fechar. */\n  linhasDaPagina: readonly HTMLElement[] = [],\n"),
 ("  const fechar = document.createElement('button');","  raiz.append(...linhasDaPagina);\n\n  const fechar = document.createElement('button');")])
ed('data/theme-sertao.json',[
 ('  "som": {\n    "_doc": "H-TELA','  "imagem": {\n    "_doc": "K-TELA-PERFIL-ALTO-E-LEVE. A linha da qualidade da imagem na caixa de opcoes de `sertao.html` (src/three/sertao/interface/qualidade.ts). As chaves de `escolhas` sao as de `ESCOLHAS` (src/three/sertao/nucleo/perfil.ts).",\n    "titulo": "Qualidade da imagem",\n    "escolhas": { "automatico": "Automática", "alto": "Alta", "leve": "Leve" }\n  },\n  "som": {\n    "_doc": "H-TELA')])
