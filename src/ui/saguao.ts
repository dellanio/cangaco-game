// J-TELA-SALA-POR-LINK — o saguao da sala, sobre a mesma superficie do menu inicial. So escreve DOM e chama o cliente
// da sala (`rede/cliente-de-sala.ts`): nunca toca no estado do jogo. Os textos vem de `data/theme-sertao.json` (`sala`).
//
// O DOM e montado UMA vez e atualizado no lugar: o servidor manda a sala de novo a cada gesto de qualquer jogador, e
// refazer os nos destruiria o botao sob o dedo (CLAUDE.md §8, "redesenho que destroi o no sob o dedo").
import temaSertao from '../../data/theme-sertao.json';
import type { ClienteDeSala, SituacaoDaSala } from '../rede/cliente-de-sala';
import type { TipoDeVaga } from '../rede/protocolo-da-sala';

const textos = temaSertao.sala;
const TIPOS_DE_VAGA: readonly TipoDeVaga[] = ['aberta', 'ia-facil', 'ia-medio', 'ia-dificil', 'fechada'];

export interface OpcoesDoSaguao {
  /** O codigo do link `/sala/<CODIGO>` que abriu a pagina, ou `null` (veio do menu: vai criar uma sala). */
  readonly codigoDoLink: string | null;
  /** As velocidades que o jogo oferece (`time.json`): o dono escolhe uma. */
  readonly velocidades: readonly number[];
  /** Os mapas que o saguao pode oferecer e quantas vagas cada um tem (J-TERRENO-MAPAS-PARA-QUATRO, R2). */
  readonly mapas: ReadonlyArray<{ readonly id: string; readonly vagas: number }>;
  nomeSalvo(): string | null;
  guardarNome(nome: string): void;
  /** O link completo de uma sala (origem da pagina + `/sala/<codigo>`). */
  linkDaSala(codigo: string): string;
  copiar(texto: string): Promise<void>;
  aoVoltarAoMenu(): void;
  /** "Criar outra sala" na tela de sala que nao existe: a pagina vai para a raiz, ja pedindo o nome. */
  aoCriarOutra(): void;
}

export interface Saguao {
  fechar(): void;
}

/** O motivo do "Comecar" desabilitado, no tema. Pura. */
export function textoDoMotivo(motivo: string | null): string | null {
  if (motivo === null) return null;
  const falta = /^falta (\d) jogador (entrar|ficar pronto)$/.exec(motivo);
  if (falta === null) return motivo;
  return (falta[2] === 'entrar' ? textos.faltaJogador : textos.faltaPronto).replace('{n}', falta[1] ?? '1');
}

function elemento<K extends keyof HTMLElementTagNameMap>(tag: K, classe = '', texto = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe !== '') e.className = classe;
  if (texto !== '') e.textContent = texto;
  return e;
}

export function montarSaguao(cliente: ClienteDeSala, opcoes: OpcoesDoSaguao): Saguao {
  const raiz = elemento('section', 'saguao');
  raiz.id = 'menu-inicial';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-label', textos.titulo);
  document.body.dataset.menu = 'aberto';
  const caixa = elemento('div', 'caixa');
  const logo = elemento('div', 'logo-do-menu');
  logo.setAttribute('role', 'img');
  logo.setAttribute('aria-label', textos.titulo);
  caixa.append(logo);

  function botao(acao: string, rotulo: string, aoClicar: () => void): HTMLButtonElement {
    const b = elemento('button', '', rotulo);
    b.type = 'button';
    b.dataset.acao = acao;
    b.addEventListener('click', () => {
      if (b.getAttribute('aria-disabled') === 'true') return;
      aoClicar();
      b.blur();
    });
    return b;
  }
  const tela = (nome: string): HTMLDivElement => {
    const t = elemento('div', 'opcoes');
    t.dataset.tela = nome;
    t.hidden = true;
    return t;
  };

  // ---- conectando / sem conexao ----
  const telaConectando = tela('conectando');
  telaConectando.append(elemento('p', 'lema', textos.conectando));
  const telaSemConexao = tela('sem-conexao');
  telaSemConexao.append(elemento('p', 'motivo', textos.semConexao), botao('voltar', textos.voltarAoMenu, opcoes.aoVoltarAoMenu));

  // ---- o nome (criar sala, ou entrar pelo link) ----
  const telaDoNome = tela('nome');
  const campoDoNome = elemento('label', 'campo');
  campoDoNome.append(elemento('span', '', textos.seuNome));
  const entradaDoNome = elemento('input');
  entradaDoNome.id = 'saguao-nome';
  entradaDoNome.maxLength = 24;
  entradaDoNome.autocomplete = 'off';
  entradaDoNome.value = opcoes.nomeSalvo() ?? '';
  campoDoNome.append(entradaDoNome);
  const nomeDigitado = (): string | null => {
    const n = entradaDoNome.value.trim();
    return n.length === 0 ? null : n;
  };
  function confirmarNome(): void {
    const nome = nomeDigitado();
    if (nome === null) { entradaDoNome.focus(); return; }
    opcoes.guardarNome(nome);
    if (opcoes.codigoDoLink === null) cliente.criar(nome);
    else cliente.entrar(opcoes.codigoDoLink, nome);
  }
  const botaoDoNome = botao(
    opcoes.codigoDoLink === null ? 'criar-sala' : 'entrar-na-sala',
    opcoes.codigoDoLink === null ? textos.criarSala : textos.entrarNaSala.replace('{codigo}', opcoes.codigoDoLink),
    confirmarNome,
  );
  entradaDoNome.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') confirmarNome(); });
  telaDoNome.append(campoDoNome, botaoDoNome, botao('voltar', textos.voltarAoMenu, opcoes.aoVoltarAoMenu));

  // ---- o saguao ----
  const telaDoSaguao = tela('saguao');
  const linhaDoLink = elemento('div', 'saguao-link');
  const codigoDoLink = elemento('code');
  codigoDoLink.id = 'saguao-link';
  const botaoCopiar = botao('copiar-link', textos.copiarLink, () => {
    const codigo = cliente.situacao().sala?.codigo;
    if (codigo === undefined) return;
    void opcoes.copiar(opcoes.linkDaSala(codigo)).then(() => {
      avisoDeCopia.textContent = textos.copiado;
      window.setTimeout(() => { avisoDeCopia.textContent = ''; }, 2000);
    });
  });
  const avisoDeCopia = elemento('span', 'motivo');
  avisoDeCopia.id = 'saguao-copiado';
  linhaDoLink.append(codigoDoLink, botaoCopiar);
  const listaDeVagas = elemento('ul', 'saguao-vagas');
  const campoDoMapa = elemento('label', 'campo');
  campoDoMapa.append(elemento('span', '', textos.mapa));
  const seletorDoMapa = elemento('select');
  seletorDoMapa.dataset.campo = 'mapa';
  seletorDoMapa.addEventListener('change', () => { cliente.mapa(seletorDoMapa.value); });
  campoDoMapa.append(seletorDoMapa);
  // a velocidade da partida: o dono escolhe, os outros veem; fixa durante o jogo
  const campoDaVelocidade = elemento('label', 'campo');
  campoDaVelocidade.append(elemento('span', '', textos.velocidade));
  const seletorDaVelocidade = elemento('select');
  seletorDaVelocidade.dataset.campo = 'velocidade';
  for (const n of opcoes.velocidades) {
    const o = elemento('option', '', textos.velocidadeValor.replace('{n}', String(n)));
    o.value = String(n);
    seletorDaVelocidade.append(o);
  }
  seletorDaVelocidade.addEventListener('change', () => { cliente.velocidade(Number(seletorDaVelocidade.value)); });
  campoDaVelocidade.append(seletorDaVelocidade);
  // R3: a nevoa do time dividida ou separada; o dono escolhe, os outros veem
  const campoDaNevoa = elemento('label', 'campo');
  const caixaDaNevoa = elemento('input');
  caixaDaNevoa.type = 'checkbox';
  caixaDaNevoa.dataset.campo = 'nevoa';
  caixaDaNevoa.addEventListener('change', () => { cliente.nevoa(caixaDaNevoa.checked); });
  campoDaNevoa.append(caixaDaNevoa, elemento('span', '', textos.nevoaDividida));
  const botaoPronto = botao('pronto', textos.pronto, () => {
    const s = cliente.situacao().sala;
    const eu = s?.vagas[s.voceE];
    cliente.pronto(!(eu?.pronto ?? false));
  });
  const botaoComecar = botao('comecar', textos.comecar, () => { cliente.iniciar(); });
  const motivoDoComecar = elemento('span', 'motivo');
  motivoDoComecar.dataset.motivo = 'comecar';
  const linhaDoComecar = elemento('div', 'opcao');
  linhaDoComecar.append(botaoComecar, motivoDoComecar);
  const botaoSair = botao('sair-da-sala', textos.sair, () => { cliente.sair(); opcoes.aoVoltarAoMenu(); });
  botaoSair.dataset.tamanho = 'pequeno';
  telaDoSaguao.append(
    elemento('p', 'lema', textos.link), linhaDoLink, avisoDeCopia,
    elemento('h2', '', textos.jogadores), listaDeVagas, campoDoMapa, campoDaVelocidade, campoDaNevoa, botaoPronto, linhaDoComecar, botaoSair,
  );

  // ---- a sala que nao existe mais ----
  const telaSemSala = tela('sem-sala');
  telaSemSala.append(
    elemento('h2', '', textos.semSala),
    botao('criar-outra', textos.criarOutra, opcoes.aoCriarOutra),
    botao('voltar', textos.voltarAoMenu, opcoes.aoVoltarAoMenu),
  );

  const linhaDoErro = elemento('p', 'motivo');
  linhaDoErro.dataset.erro = '';
  const telas = [telaConectando, telaSemConexao, telaDoNome, telaDoSaguao, telaSemSala];
  caixa.append(...telas, linhaDoErro);
  raiz.append(caixa);
  document.body.append(raiz);

  // as linhas das vagas, reaproveitadas entre as atualizacoes
  interface Linha { li: HTMLLIElement; nome: HTMLElement; marca: HTMLElement; controle: HTMLElement; seletor: HTMLSelectElement | null; time: HTMLSelectElement | null }
  const linhas = new Map<number, Linha>();

  function linhaDaVaga(indice: number): Linha {
    const existente = linhas.get(indice);
    if (existente !== undefined) return existente;
    const li = elemento('li', 'saguao-vaga');
    li.dataset.vaga = String(indice);
    const quem = elemento('div', 'quem');
    const nome = elemento('strong');
    const marca = elemento('span', 'marca');
    quem.append(nome, marca);
    const controle = elemento('div');
    // J-COMBATE-TIMES-E-QUATRO-LADOS (R5): o time da vaga; o dono escolhe, os outros veem o texto em `marca`
    const time = elemento('select');
    time.dataset.vagaTime = String(indice);
    for (const [valor, rotulo] of [['', textos.times.porSi], ['0', textos.times['0']], ['1', textos.times['1']]] as const) {
      const o = elemento('option', '', rotulo);
      o.value = valor;
      time.append(o);
    }
    time.addEventListener('change', () => { cliente.time(indice, time.value === '' ? null : Number(time.value)); });
    li.append(quem, controle, time);
    listaDeVagas.append(li);
    const nova: Linha = { li, nome, marca, controle, seletor: null, time };
    linhas.set(indice, nova);
    return nova;
  }

  function seletorDeTipo(indice: number): HTMLSelectElement {
    const sel = elemento('select');
    sel.dataset.vagaTipo = String(indice);
    for (const tipo of TIPOS_DE_VAGA) {
      const o = elemento('option', '', textos.tiposDeVaga[tipo]);
      o.value = tipo;
      sel.append(o);
    }
    sel.addEventListener('change', () => { cliente.vaga(indice, sel.value as TipoDeVaga); });
    return sel;
  }

  let entrouAutomatico = false;
  function atualizar(s: SituacaoDaSala): void {
    const mostrar = s.fase === 'conectando' ? telaConectando
      : s.fase === 'sem-conexao' ? telaSemConexao
        : s.fase === 'fora-da-sala' ? telaDoNome
          : s.fase === 'saguao' ? telaDoSaguao
            : s.fase === 'sem-sala' ? telaSemSala : null;
    for (const t of telas) t.hidden = t !== mostrar;
    raiz.dataset.fase = s.fase;
    const erro = s.erro === null || s.fase === 'sem-sala' ? '' : (textos.erros as Readonly<Record<string, string | undefined>>)[s.erro.codigo] ?? s.erro.texto;
    linhaDoErro.textContent = erro;

    // entrar pelo link com o nome ja guardado: sem perguntar de novo
    if (s.fase === 'fora-da-sala' && opcoes.codigoDoLink !== null && !entrouAutomatico) {
      const salvo = opcoes.nomeSalvo();
      if (salvo !== null && salvo.trim().length > 0) {
        entrouAutomatico = true;
        cliente.entrar(opcoes.codigoDoLink, salvo.trim());
      }
    }
    const sala = s.sala;
    if (s.fase !== 'saguao' || sala === null) return;

    codigoDoLink.textContent = opcoes.linkDaSala(sala.codigo);
    const souDono = sala.voceE === sala.dono;
    for (const v of sala.vagas) {
      const linha = linhaDaVaga(v.indice);
      const ocupadaPorHumano = v.tipo === 'aberta' && v.nome !== undefined;
      linha.li.dataset.pronto = String(v.pronto);
      linha.li.dataset.tipo = ocupadaPorHumano ? 'humano' : v.tipo;
      linha.nome.textContent = ocupadaPorHumano || v.tipo.startsWith('ia-')
        ? `${v.nome ?? ''}${v.indice === sala.voceE ? ` (${textos.voce})` : ''}`
        : v.tipo === 'fechada' ? textos.vagaFechada : textos.vagaAberta;
      const marcas: string[] = [];
      if (v.indice === sala.dono) marcas.push(textos.marcaDoDono);
      if (ocupadaPorHumano) marcas.push(v.pronto ? textos.marcaPronto : textos.marcaNaoPronto);
      if (ocupadaPorHumano && !v.conectado) marcas.push(textos.marcaDesconectado);
      if (v.time !== null) marcas.push((textos.times as Readonly<Record<string, string | undefined>>)[String(v.time)] ?? '');
      // o seletor de time: so o dono, e so numa vaga que e de alguem (gente ou IA); vaga aberta vazia ou fechada nao joga
      const joga = ocupadaPorHumano || v.tipo.startsWith('ia-');
      if (linha.time !== null) {
        linha.time.hidden = !(souDono && joga);
        const valor = v.time === null ? '' : String(v.time);
        if (linha.time.value !== valor && document.activeElement !== linha.time) linha.time.value = valor;
      }
      linha.marca.textContent = marcas.join(' · ');
      // o dono escolhe o tipo das vagas que nao sao de gente; as outras mostram so o texto
      const escolhivel = souDono && v.indice !== sala.dono && !ocupadaPorHumano;
      if (escolhivel) {
        if (linha.seletor === null) {
          linha.seletor = seletorDeTipo(v.indice);
          linha.controle.replaceChildren(linha.seletor);
        }
        if (linha.seletor.value !== v.tipo && document.activeElement !== linha.seletor) linha.seletor.value = v.tipo;
      } else if (linha.seletor !== null) {
        linha.seletor = null;
        linha.controle.replaceChildren();
      }
    }
    // o mapa: o dono troca, os outros veem; so oferece o que cabe nas vagas ocupadas (gente e IA) e o que ja esta escolhido
    const ocupadas = sala.vagas.filter((v) => v.tipo.startsWith('ia-') || (v.tipo === 'aberta' && v.nome !== undefined)).length;
    const cabem = opcoes.mapas.filter((m) => m.vagas >= ocupadas || m.id === sala.mapa).map((m) => m.id);
    if (seletorDoMapa.options.length !== cabem.length || [...seletorDoMapa.options].some((o, i) => o.value !== cabem[i])) {
      seletorDoMapa.replaceChildren();
      for (const id of cabem) {
        const o = elemento('option', '', (textos.mapas as Readonly<Record<string, string | undefined>>)[id] ?? id);
        o.value = id;
        seletorDoMapa.append(o);
      }
    }
    if (seletorDoMapa.value !== sala.mapa) seletorDoMapa.value = sala.mapa;
    seletorDoMapa.disabled = !souDono;
    if (seletorDaVelocidade.value !== String(sala.velocidade)) seletorDaVelocidade.value = String(sala.velocidade);
    seletorDaVelocidade.disabled = !souDono;
    if (caixaDaNevoa.checked !== sala.nevoaCompartilhada) caixaDaNevoa.checked = sala.nevoaCompartilhada;
    caixaDaNevoa.disabled = !souDono;

    const eu = sala.vagas[sala.voceE];
    botaoPronto.textContent = eu?.pronto === true ? textos.naoPronto : textos.pronto;
    // "Comecar" so para o dono; desabilitado com o motivo (aria-disabled: segue focavel, o leitor de tela le o motivo)
    linhaDoComecar.hidden = !souDono;
    const motivo = textoDoMotivo(cliente.motivoDeNaoComecar());
    botaoComecar.setAttribute('aria-disabled', String(motivo !== null));
    motivoDoComecar.textContent = motivo ?? '';
  }
  cliente.aoMudar(atualizar);
  atualizar(cliente.situacao());

  return {
    fechar() {
      raiz.remove();
      delete document.body.dataset.menu;
    },
  };
}
