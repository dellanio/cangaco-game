import sys,json; S='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad'; sys.path.insert(0,S)
from ed import ed
p='tests/helpers/planos-da-campanha.json'; t=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in t else '\n'; t=t.replace('\r\n','\n')
i=t.index('"fase-08-santa-rita"'); a,b=t[:i],t[i:]
for x,y in [('"obras": ["woodcutters", "sawmill", "weapons_workshop", "weapons_workshop"],','"obras": ["quarry", "woodcutters", "sawmill", "weapons_workshop"],'),('"atacarDe": 5000,\n      "atacarAte": 6000,\n      "firme"','"atacarDe": 4000,\n      "atacarAte": 6000,\n      "firme"')]:
    assert b.count(x)==1,(x,b.count(x)); b=b.replace(x,y)
t=a+b; json.loads(t); open(p,'w',encoding='utf8',newline='').write(t.replace('\n',nl))
ed('tests/I-IA-CAMPANHA.test.ts',[("""  it('o reforco equipa pelo quartel, a sobra para no teto, e para sem quartel', () => {
    const id = 'fase-01-pianco';
""","""  it('o reforco equipa pelo quartel, a sobra para no teto, e para sem quartel', () => {
    // Patos, e nao mais Pianco: em Pianco o teto da sobra agora e zero (o caso seguinte)
    const id = 'fase-02-patos';
"""),("""  it('as obras viram plantas do lado da IA depois do tick delas', () => {
""","""  it('com teto zero o reforco so repoe a guarda: inteira, ninguem nasce; falta um, volta um', () => {
    const id = 'fase-01-pianco';
    const d = dadosDaFase(id);
    const { reforco } = d.campanha.fases.find((f) => f.id === id)!.lados.find((l) => l.lado === 1)!.ia!;
    expect(reforco!.maximoDaSobra).toBe(0);
    const s0 = criarFase(id, d);
    const guarda = militares(s0, 1, d);
    const primeiraLeva = Math.min(...d.campanha.fases.find((f) => f.id === id)!.ondas.map((o) => o.tick));
    expect(reforco!.ticks * 2).toBeLessThan(primeiraLeva);
    expect(militares(correr(s0, reforco!.ticks * 2, d), 1, d)).toHaveLength(guarda.length);
    // um a menos: a vaga dele volta a encher, e para ai
    const caiu = guarda[0]!.id;
    const porId = Object.fromEntries(Object.entries(s0.unidades.porId).filter(([k]) => k !== caiu));
    const semUm: GameState = { ...s0, unidades: { ...s0.unidades, porId, ordem: s0.unidades.ordem.filter((k) => k !== caiu) } };
    expect(militares(semUm, 1, d)).toHaveLength(guarda.length - 1);
    expect(militares(correr(semUm, reforco!.ticks * 2, d), 1, d)).toHaveLength(guarda.length);
  }, 120_000);

  it('as obras viram plantas do lado da IA depois do tick delas', () => {
""")])
ed('tests/I-TERRENO-FASE-NA-SIM.test.ts',[("      expect(s.fase).toEqual({ id: fase.id, numero: fase.fase, inicio: 0, ondasDisparadas: 0, tropasDasOndas: [], contagem: {} });","      // K-COMBATE-FASE-COM-MARCOS: a fase que tem portao comeca com ele trancado\n      expect(s.fase).toEqual({ id: fase.id, numero: fase.fase, inicio: 0, ondasDisparadas: 0, tropasDasOndas: [], contagem: {}, ...('portao' in fase ? { portao: 'trancado' } : {}) });")])
