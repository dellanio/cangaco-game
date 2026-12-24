p='tools/sertao/mao.mjs'
t=open(p,encoding='utf8',newline='').read(); assert '\r' not in t
a='''        for (const [m, n] of Object.entries(c.cota)) if (n > 0) await noPainel(`#painel-predio [data-encomenda="${m}"] [data-feira-controle="mais"]`, { shift: n >= 10 });
        return undefined;
'''
b='''        for (const [m, n] of Object.entries(c.cota)) await encomendar(m, n);
        return undefined;
'''
assert t.count(a)==1; t=t.replace(a,b)
a='''  async function abaDeConstruir(s) {'''
b='''  /** Os botoes de mais e menos ate o numero pedido: Shift+clique anda dez. O numero so muda no passo seguinte, e por isso se espera por ele. */
  async function encomendar(mercadoria, quer) {
    const linha = `#painel-predio [data-encomenda="${mercadoria}"]`;
    const falta = () => ver((l) => Number(document.querySelector(l)?.dataset.falta ?? NaN), linha);
    for (let i = 0; i < 24; i += 1) {
      const tem = await falta();
      if (tem === quer) return;
      if (Number.isNaN(tem)) throw new Error(`mao: o painel nao encomenda ${mercadoria}`);
      await pausar(false);
      try {
        await apertar(`${linha} [data-feira-controle="${quer > tem ? 'mais' : 'menos'}"]`, { shift: Math.abs(quer - tem) >= 10 });
        await aba.waitForFunction(({ l, antes }) => Number(document.querySelector(l)?.dataset.falta ?? NaN) !== antes, { l: linha, antes: tem }, { timeout: 4000 });
      } finally { await pausar(true); }
    }
    throw new Error(`mao: a encomenda de ${mercadoria} nao chegou a ${quer}`);
  }
  async function abaDeConstruir(s) {'''
assert t.count(a)==1; t=t.replace(a,b)
open(p,'w',encoding='utf8',newline='').write(t)
