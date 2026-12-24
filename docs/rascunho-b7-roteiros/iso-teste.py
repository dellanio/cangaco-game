p='tests/sertao/K-TELA-SERTAO-ISOLAMENTO.test.ts'
b=open(p,'rb').read(); crlf=b'\r\n' in b; t=b.decode('utf8').replace('\r\n','\n')
def troca(a,n):
    global t
    assert t.count(a)==1,a
    t=t.replace(a,n)
troca("violacoesDoBuild, violacoesDoCss, violacoesDosImports }","violacoesDoBuild, violacoesDoCss, violacoesDoFecho, violacoesDosImports }")
troca("    expect(violacoesDosImports([ENTRADA])).toEqual([]);\n  });\n","""    expect(violacoesDoFecho(fecho)).toEqual([]);
  });
  // K-ENTREGA-ISOLAMENTO-LE-UMA-VEZ
  it('cada caminho e lido uma vez so, mesmo pedido por muitos e com a extensao por descobrir', () => {
    const arvore: Record<string, string> = {
      'a.ts': "import './b'; import './c'; import './d.json';", 'b.ts': "import './c'; import './a'; import './fora';", 'c.ts': "import './b'; import 'phaser';", 'd.json': '{}',
    };
    const pedidos = new Map<string, number>();
    const fecho = fechoDeImports(['a.ts'], (c) => { pedidos.set(c, (pedidos.get(c) ?? 0) + 1); return arvore[c] ?? null; });
    expect([...pedidos].filter(([, n]) => n > 1)).toEqual([]);
    expect([...fecho.keys()].sort()).toEqual(['a.ts', 'b.ts', 'c.ts', 'd.json', 'fora (nao encontrado)', 'node_modules/phaser']);
    expect(violacoesDoFecho(fecho)).toEqual(violacoesDosImports(['a.ts'], (c) => arvore[c] ?? null));
    expect(violacoesDoFecho(fecho)).toEqual([{ arquivo: 'node_modules/phaser', motivo: 'phaser', corrente: ['a.ts', 'c.ts', 'node_modules/phaser'] }]);
  });
""")
open(p,'wb').write((t.replace('\n','\r\n') if crlf else t).encode('utf8'))
