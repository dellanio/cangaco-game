def troca(p, pares):
    b=open(p,'rb').read(); crlf=b'\r\n' in b; t=b.decode('utf8').replace('\r\n','\n')
    for a,n in pares:
        assert t.count(a)==1,(p,a[:60],t.count(a)); t=t.replace(a,n)
    open(p,'wb').write((t.replace('\n','\r\n') if crlf else t).encode('utf8'))
troca('tools/shots/arquivo/F26b.js',[(
"""  const destino = { gx: u1.gx, gy: u1.gy + 4 };
  await apertar(pontoDoTile(destino.gx, destino.gy, s.camera), { button: 'right' });
""",
"""  const destino = { gx: u1.gx, gy: u1.gy + 4 };
  // K-ENTREGA-ROTEIROS-DA-BATALHA: a barra da tropa ocupa o pe da tela; a camera desce ate o destino aparecer acima dela
  await centrarNoEixo(u1.gy + 3, 'y');
  s = await estado();
  const noDestino = pontoDoTile(destino.gx, destino.gy, s.camera);
  const sobOPonto = await page.evaluate((p) => {
    const e = window.document.elementFromPoint(p.x, p.y);
    return e === null ? 'nada' : `${e.tagName.toLowerCase()}#${e.closest('[id]')?.id ?? ''}`;
  }, noDestino);
  afirmar(sobOPonto.startsWith('canvas'), `o clique do destino deveria cair no mapa, e quem esta ali e ${sobOPonto}`);
  await apertar(noDestino, { button: 'right' });
""")])
troca('tools/shots/I-ARTE-UNIDADES-PIXELLAB-V2.js',[(
"""    unidades.ordem.push(id);
  });
""",
"""    unidades.ordem.push(id);
  });
  // K-ENTREGA-ROTEIROS-DA-BATALHA: a cabra sem bando entraria no da tropa vizinha, como recruta, e sairia andando antes de
  // respirar. Com o bando dela, fica onde o save a pos.
  const { grupos } = salvo.estado;
  grupos.lista.push({ id: `g${grupos.proximo}`, lado: modelo.lado, classe: 'corpoACorpo', membros: ['v2-militia'], colunas: 1, direcao: 4 });
  grupos.proximo += 1;
"""),(
"""  const resultado = {};
  ids.forEach((id, i) => {
""",
"""  const cabra = (await estado()).unidadesRenderizadas.find((u) => u.id === 'v2-militia');
  afirmar(cabra.gx === modelo.gx + 2 && cabra.gy === modelo.gy, `a cabra fica no lugar enquanto respira: ${cabra.gx},${cabra.gy}`);
  const resultado = {};
  ids.forEach((id, i) => {
""")])
troca('tools/shots/I-TELA-MILITAR-VIRA-PARA-ONDE-ANDA.js',[(
"""  // a virada do desenho e suave (um octante por `passoDaViradaTicks`): de norte a sul sao quatro passos
  await page.waitForTimeout(2000);
  s = await estado();
""",
"""  // a virada do desenho e suave (um octante por `passoDaViradaTicks`): de norte a sul sao quatro passos. Ela so anda quando
  // a tela desenha, e maquina carregada desenha pouco: espera-se pela virada, com limite (K-ENTREGA-ROTEIROS-DA-BATALHA)
  s = await estado();
  for (let i = 0; i < 60 && cabras(s).some((u) => u.direcao !== 's'); i += 1) {
    await page.waitForTimeout(250);
    s = await estado();
  }
""")])
troca('tools/shot.js',[(
"""    await page.goto(`http://localhost:${PORTA}/?pausado`);
""",
"""    // o prazo e so para o caso de travar (CLAUDE.md §8): com a maquina carregada, 30 s nao bastaram (K-ENTREGA-ROTEIROS-DA-BATALHA)
    await page.goto(`http://localhost:${PORTA}/?pausado`, { timeout: PRAZO_DE_ABRIR_MS });
""")])
